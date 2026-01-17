// 测试 SDS API
const https = require('https');

const SDS_CONFIG = {
  baseUrl: 'https://merchantapi.sdspod.com',
  appId: 'd6397q2ctpqz4k8eqdp8d8y48uo0dmxn',
  appSecret: 'c1ilp66k6t6p2bnmwerqstrhaklnk6uflfknc20oxht2p0f44svqr0n173x7g3zxpm8lw54558cbemynl7hz85vmeoamv6qrn8nqz1ilo5q0mq0su9l5kyp5yzz0lluo',
};

function request(url, options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function main() {
  console.log('1. 获取 SDS Token...');
  
  const tokenRes = await request(
    `${SDS_CONFIG.baseUrl}/oauth/token`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' } },
    { grant_type: 'app', appid: SDS_CONFIG.appId, appsecret: SDS_CONFIG.appSecret }
  );
  
  console.log('Token 响应:', JSON.stringify(tokenRes, null, 2));
  
  if (tokenRes.access_token) {
    console.log('\n2. 获取产品列表...');
    const productsRes = await request(
      `${SDS_CONFIG.baseUrl}/api/v1/products?page=1&limit=5`,
      { method: 'GET', headers: { 'Authorization': `Bearer ${tokenRes.access_token}` } }
    );
    console.log('产品列表:', JSON.stringify(productsRes, null, 2));
  }
}

main().catch(console.error);
