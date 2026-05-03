const cheerio = require('cheerio');
const httpClient = require('../httpClient');
const logger = require('../../utils/logger');

const SOURCE_NAME = 'Cyprus Mail';
const BASE_URL = 'https://cyprus-mail.com';
const LISTING_PATH = '/category/whats-on/';

function absoluteUrl(href) {
  if (!href) return '';
  if (href.startsWith('http')) return href;
  if (href.startsWith('//')) return `https:${href}`;
  return `${BASE_URL}${href.startsWith('/') ? '' : '/'}${href}`;
}

async function fetchListing() {
  const url = `${BASE_URL}${LISTING_PATH}`;
  const { data } = await httpClient.get(url);
  return cheerio.load(data);
}

async function fetchArticle(url) {
  try {
    const { data } = await httpClient.get(url);
    return cheerio.load(data);
  } catch (err) {
    logger.warn(`Cyprus Mail: failed to fetch article ${url}: ${err.message}`);
    return null;
  }
}

function extractListingItems($) {
  const items = [];

  $('article, .post, .archive-post, .entry').each((_, el) => {
    const $el = $(el);
    const titleEl = $el.find('h2 a, h3 a, .entry-title a').first();
    const title = titleEl.text().trim();
    const url = absoluteUrl(titleEl.attr('href'));
    if (!title || !url) return;

    const excerpt = $el.find('.entry-summary, .excerpt, p').first().text().trim();
    const imageUrl =
      $el.find('img').attr('data-src') ||
      $el.find('img').attr('src') ||
      $el.find('img').attr('data-lazy-src') ||
      '';

    items.push({ title, url, excerpt, imageUrl: absoluteUrl(imageUrl) });
  });

  return items;
}

function extractArticleDetails($, fallback) {
  const title = $('h1.entry-title, h1.post-title, h1').first().text().trim() || fallback.title;

  const paragraphs = $('.entry-content p, .post-content p, article p')
    .map((_, el) => $(el).text().trim())
    .get()
    .filter((t) => t.length > 0);

  const description = paragraphs.slice(0, 3).join(' ').trim() || fallback.excerpt;

  const datetimeAttr = $('time[datetime]').attr('datetime');
  let startDate = null;
  if (datetimeAttr) {
    const d = new Date(datetimeAttr);
    if (!isNaN(d)) startDate = d;
  }

  if (!startDate) {
    const fullText = `${title} ${description}`;
    const m = fullText.match(/(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
    if (m) startDate = new Date(`${m[1]} ${m[2]} ${m[3]}`);
  }

  const priceText = (description.match(/(€\s?\d+(?:[.,]\d+)?|free|δωρεάν)/i) || [])[0] || '';

  const venueMatch = description.match(/at\s+([A-Z][A-Za-z\s'&.\-]{3,60}?)(?:[,.]|$)/);
  const venue = venueMatch ? venueMatch[1].trim() : '';

  const imageUrl =
    $('meta[property="og:image"]').attr('content') ||
    $('.entry-content img').first().attr('src') ||
    fallback.imageUrl ||
    '';

  return {
    title,
    description,
    venue,
    startDate,
    priceText,
    imageUrl,
    sourceUrl: fallback.url,
    tags: ['cyprus-mail'],
  };
}

async function scrape({ maxArticles = 12 } = {}) {
  try {
    const $ = await fetchListing();
    const listing = extractListingItems($).slice(0, maxArticles);
    if (!listing.length) {
      logger.warn('Cyprus Mail: no listing items found (selector may be outdated)');
      return [];
    }

    const results = [];
    for (const item of listing) {
      const $a = await fetchArticle(item.url);
      if (!$a) continue;
      const details = extractArticleDetails($a, item);
      if (details && details.startDate) {
        results.push(details);
      }
    }

    logger.info(`Cyprus Mail: scraped ${results.length} dated events from ${listing.length} listings`);
    return results;
  } catch (err) {
    logger.warn(`Cyprus Mail scraper failed: ${err.message}`);
    return [];
  }
}

module.exports = {
  name: SOURCE_NAME,
  scrape,
};
