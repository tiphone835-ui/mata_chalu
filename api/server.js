// Maata Chalu Serverless Health & API Endpoint
module.exports = (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify({
    name: 'Maata Chalu (మాట చాలు) Voice-First Clinical Co-Pilot',
    version: '1.0.0-hackathon-mvp',
    status: 'healthy',
    hackathon: 'Scaler x Wispr Flow Hackathon',
    deployment: 'Vercel Serverless',
    timestamp: new Date().toISOString()
  }, null, 2));
};
