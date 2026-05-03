const logger = require('../../utils/logger');

const SOURCE_NAME = 'Visit Cyprus';
const BASE_URL = 'https://www.visitcyprus.com';
const LISTING_URL = `${BASE_URL}/index.php/en/discovercyprus/events-festivals`;

let puppeteer;
try {
  puppeteer = require('puppeteer');
} catch (e) {
  puppeteer = null;
}

function absoluteUrl(href) {
  if (!href) return '';
  if (href.startsWith('http')) return href;
  if (href.startsWith('//')) return `https:${href}`;
  return `${BASE_URL}${href.startsWith('/') ? '' : '/'}${href}`;
}

async function scrape({ maxItems = 20 } = {}) {
  if (!puppeteer) {
    logger.warn('Visit Cyprus: puppeteer not installed, skipping');
    return [];
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: process.env.PUPPETEER_HEADLESS || 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 CyprusHappeningsBot/1.0'
    );
    await page.setDefaultNavigationTimeout(30000);

    await page.goto(LISTING_URL, { waitUntil: 'domcontentloaded' });

    const items = await page.evaluate(() => {
      const results = [];
      const cards = document.querySelectorAll(
        'article, .event-item, .event-card, .item, .blog-item, .news-item, li.row'
      );

      cards.forEach((card) => {
        const titleEl = card.querySelector('h2 a, h3 a, .title a, a.title, h2, h3');
        const title = (titleEl?.textContent || '').trim();
        if (!title) return;

        const linkEl = card.querySelector('a[href]');
        const url = linkEl?.getAttribute('href') || '';

        const dateEl = card.querySelector('time, .date, .event-date, .post-date');
        const dateText = (dateEl?.getAttribute('datetime') || dateEl?.textContent || '').trim();

        const descEl = card.querySelector('.excerpt, .summary, p');
        const description = (descEl?.textContent || '').trim();

        const imgEl = card.querySelector('img');
        const imageUrl =
          imgEl?.getAttribute('data-src') ||
          imgEl?.getAttribute('src') ||
          imgEl?.getAttribute('data-lazy-src') ||
          '';

        results.push({ title, url, dateText, description, imageUrl });
      });

      return results;
    });

    const mapped = items
      .slice(0, maxItems)
      .map((item) => ({
        title: item.title,
        description: item.description,
        venue: '',
        startDate: item.dateText,
        priceText: '',
        imageUrl: absoluteUrl(item.imageUrl),
        sourceUrl: absoluteUrl(item.url) || LISTING_URL,
        tags: ['visit-cyprus', 'tourism'],
      }));

    logger.info(`Visit Cyprus: scraped ${mapped.length} candidate events`);
    return mapped;
  } catch (err) {
    logger.warn(`Visit Cyprus scraper failed: ${err.message}`);
    return [];
  } finally {
    if (browser) {
      try { await browser.close(); } catch (_) { /* ignore */ }
    }
  }
}

module.exports = {
  name: SOURCE_NAME,
  scrape,
};
