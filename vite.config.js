import {defineConfig, loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import handler from './api/claude.js';
import parseReportHandler from './api/parse-report.js';

export default defineConfig(({mode}) => {
  Object.assign(process.env,loadEnv(mode,process.cwd(),''));
  return {
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
    plugins:[
      react(),
      tailwind(),
      {
        name:'local-api',
        configureServer(server){
          server.middlewares.use('/api/parse-report', async (req, res) => {
            let body = '';
            for await (const chunk of req) {
              body += chunk;
              if (body.length > 10000000) {
                res.statusCode = 413;
                res.end(JSON.stringify({ error: { message: 'File too large' } }));
                return;
              }
            }
            req.body = body;
            res.status = (code) => { res.statusCode = code; return res; };
            res.json = (data) => {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
            };
            await parseReportHandler(req, res);
          });
          server.middlewares.use('/api/claude', async (req, res) => {
            let body = '';
            for await (const chunk of req) {
              body += chunk;
              if (body.length > 4300000) {
                res.statusCode = 413;
                res.end(JSON.stringify({ error: { message: 'File too large' } }));
                return;
              }
            }
            req.body = body;
            res.status = (code) => { res.statusCode = code; return res; };
            res.json = (data) => {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
            };
            await handler(req, res);
          });
        }
      }
    ]
  };
});
