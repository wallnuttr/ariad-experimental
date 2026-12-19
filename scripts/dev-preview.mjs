/**
 * Saf JavaScript yerel önizleme sunucusu (native .node ikilisi gerektirmez).
 * Windows Smart App Control'ün Rollup native eklentisini engellediği ortamlarda
 * Vite yerine anında çalışır: src/*.jsx dosyalarını @babel/core ile derler ve
 * /api/* isteklerini http://localhost:3001 API sunucusuna yönlendirir.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_ROOT = path.resolve(__dirname, '..');

const PORT = Number(process.env.DEV_PORT) || 5173;
const API_HOST = '127.0.0.1';
const API_PORT = Number(process.env.API_PORT || process.env.PORT) || 3001;

const require = createRequire(path.join(APP_ROOT, 'package.json'));
const babel = require('@babel/core');
const t = require('@babel/types');

function cleanJsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/);
  let lastNonEmptyLine = 0;
  for (let i = 0; i < lines.length; i += 1) {
    if (/[^ \t]/.test(lines[i])) lastNonEmptyLine = i;
  }
  let str = '';
  for (let i = 0; i < lines.length; i += 1) {
    const isFirst = i === 0;
    const isLast = i === lines.length - 1;
    const isLastNonEmpty = i === lastNonEmptyLine;
    let trimmed = lines[i].replace(/\t/g, ' ');
    if (!isFirst) trimmed = trimmed.replace(/^ +/, '');
    if (!isLast) trimmed = trimmed.replace(/ +$/, '');
    if (trimmed) {
      if (!isLastNonEmpty) trimmed += ' ';
      str += trimmed;
    }
  }
  return str;
}

function jsxNameToExpr(node) {
  if (t.isJSXIdentifier(node)) {
    const name = node.name;
    if (/^[a-z]/.test(name) || name.includes('-')) {
      return t.stringLiteral(name);
    }
    return t.identifier(name);
  }
  if (t.isJSXMemberExpression(node)) {
    return t.memberExpression(jsxNameToExpr(node.object), t.identifier(node.property.name));
  }
  if (t.isJSXNamespacedName(node)) {
    return t.stringLiteral(`${node.namespace.name}:${node.name.name}`);
  }
  return t.stringLiteral('div');
}

function buildPropsExpr(attributes) {
  if (!attributes || attributes.length === 0) return t.nullLiteral();
  const hasSpread = attributes.some((a) => t.isJSXSpreadAttribute(a));
  if (!hasSpread) {
    const props = attributes.map((attr) => {
      const keyName = t.isJSXNamespacedName(attr.name)
        ? `${attr.name.namespace.name}:${attr.name.name.name}`
        : attr.name.name;
      const key = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(keyName)
        ? t.identifier(keyName)
        : t.stringLiteral(keyName);
      let val;
      if (!attr.value) {
        val = t.booleanLiteral(true);
      } else if (t.isStringLiteral(attr.value)) {
        val = t.stringLiteral(attr.value.value.replace(/\r?\n\s*/g, ' '));
      } else if (t.isJSXExpressionContainer(attr.value)) {
        val = attr.value.expression;
      } else {
        val = attr.value;
      }
      return t.objectProperty(key, val);
    });
    return t.objectExpression(props);
  }

  const args = [t.objectExpression([])];
  let currentProps = [];
  const flushProps = () => {
    if (currentProps.length > 0) {
      args.push(t.objectExpression(currentProps));
      currentProps = [];
    }
  };
  for (const attr of attributes) {
    if (t.isJSXSpreadAttribute(attr)) {
      flushProps();
      args.push(attr.argument);
    } else {
      const keyName = t.isJSXNamespacedName(attr.name)
        ? `${attr.name.namespace.name}:${attr.name.name.name}`
        : attr.name.name;
      const key = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(keyName)
        ? t.identifier(keyName)
        : t.stringLiteral(keyName);
      let val;
      if (!attr.value) val = t.booleanLiteral(true);
      else if (t.isStringLiteral(attr.value)) val = t.stringLiteral(attr.value.value);
      else if (t.isJSXExpressionContainer(attr.value)) val = attr.value.expression;
      else val = attr.value;
      currentProps.push(t.objectProperty(key, val));
    }
  }
  flushProps();
  return t.callExpression(t.memberExpression(t.identifier('Object'), t.identifier('assign')), args);
}

function buildChildren(children) {
  const out = [];
  for (const child of children) {
    if (t.isJSXText(child)) {
      const text = cleanJsxText(child.value);
      if (text) out.push(t.stringLiteral(text));
    } else if (t.isJSXExpressionContainer(child)) {
      if (!t.isJSXEmptyExpression(child.expression)) {
        out.push(child.expression);
      }
    } else if (t.isJSXSpreadChild(child)) {
      out.push(t.spreadElement(child.expression));
    } else {
      out.push(child);
    }
  }
  return out;
}

function simpleJsxPlugin() {
  return {
    visitor: {
      ImportDeclaration(p) {
        if (p.node.source.value.endsWith('.css')) {
          p.remove();
        }
      },
      JSXElement: {
        exit(p) {
          const tag = jsxNameToExpr(p.node.openingElement.name);
          const props = buildPropsExpr(p.node.openingElement.attributes);
          const children = buildChildren(p.node.children);
          p.replaceWith(
            t.callExpression(
              t.memberExpression(t.identifier('React'), t.identifier('createElement')),
              [tag, props, ...children]
            )
          );
        },
      },
      JSXFragment: {
        exit(p) {
          const children = buildChildren(p.node.children);
          p.replaceWith(
            t.callExpression(
              t.memberExpression(t.identifier('React'), t.identifier('createElement')),
              [t.memberExpression(t.identifier('React'), t.identifier('Fragment')), t.nullLiteral(), ...children]
            )
          );
        },
      },
    },
  };
}

function transpileFile(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const result = babel.transformSync(source, {
    filename: filePath,
    parserOpts: { sourceType: 'module', plugins: ['jsx'] },
    plugins: [simpleJsxPlugin],
    babelrc: false,
    configFile: false,
  });
  let code = result.code || '';
  if (filePath.endsWith('.jsx') && !/import\s+React\b/.test(code)) {
    code = `import React from 'react';\n${code}`;
  }
  return code;
}

function renderIndexHtml() {
  const rawHtml = fs.readFileSync(path.join(APP_ROOT, 'index.html'), 'utf8');
  const css = fs
    .readFileSync(path.join(APP_ROOT, 'src/index.css'), 'utf8')
    .replace(/^@import\s+["']tailwindcss["'];?\s*/m, '');
  const injection = `
    <script type="importmap">
      {
        "imports": {
          "react": "https://esm.sh/react@19.1.0",
          "react-dom/client": "https://esm.sh/react-dom@19.1.0/client",
          "lucide-react": "https://esm.sh/lucide-react@0.511.0?deps=react@19.1.0",
          "qrcode": "https://esm.sh/qrcode@1.5.4"
        }
      }
    </script>
    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
    <style type="text/tailwindcss">
      ${css}
    </style>
  </head>`;
  return rawHtml.replace('</head>', injection);
}

function proxyApi(req, res) {
  const proxyReq = http.request(
    {
      hostname: API_HOST,
      port: API_PORT,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: `${API_HOST}:${API_PORT}` },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );
  proxyReq.on('error', (err) => {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: `API proxy error: ${err.message}` }));
  });
  req.pipe(proxyReq);
}

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];

  if (cleanUrl.startsWith('/api/')) {
    return proxyApi(req, res);
  }

  if (cleanUrl === '/' || cleanUrl === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(renderIndexHtml());
    return;
  }

  const relPath = cleanUrl.replace(/^\/+/, '');
  const absPath = path.resolve(APP_ROOT, relPath);
  if (!absPath.startsWith(APP_ROOT) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(renderIndexHtml());
    return;
  }

  if (absPath.endsWith('.jsx') || absPath.endsWith('.js') || absPath.endsWith('.mjs')) {
    try {
      const code = transpileFile(absPath);
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(code);
    } catch (err) {
      console.error('[Transpile error]', absPath, err);
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Transpile error in ${relPath}: ${err.message}`);
    }
    return;
  }

  if (absPath.endsWith('.css')) {
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
    fs.createReadStream(absPath).pipe(res);
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
  fs.createReadStream(absPath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Ariad Dev Preview] http://localhost:${PORT} hazir (API -> http://localhost:${API_PORT})`);
});
