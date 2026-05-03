const axios = require('axios');

const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ' +
    'Chrome/124.0.0.0 Safari/537.36 CyprusHappeningsBot/1.0',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-GB,en;q=0.9,el;q=0.8',
};

const httpClient = axios.create({
  timeout: 15000,
  headers: DEFAULT_HEADERS,
  maxRedirects: 5,
  validateStatus: (s) => s >= 200 && s < 400,
});

module.exports = httpClient;
