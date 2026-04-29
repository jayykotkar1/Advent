const app = require('./app');
const config = require('./config');

const startServer = () => {
  app.listen(config.port, () => {
    console.log(`\n🚀 Advent Engineer API`);
    console.log(`   Environment : ${config.nodeEnv}`);
    console.log(`   Port        : ${config.port}`);
    console.log(`   OCR Service : ${config.ocrServiceUrl}`);
    console.log(`   Health      : http://localhost:${config.port}/api/health\n`);
  });
};

startServer();
