const express = require('express');
const router = express.Router();
const axios = require('axios');
const cheerio = require('cheerio');
const NodeCache = require('node-cache');
const https = require('https');
const axiosRetry = require('axios-retry').default;

// Setup Cache
// months: 1 hour (3600s), items: 10 minutes (600s)
const cache = new NodeCache();

// Base URL
const YAS_ARCHIVE_URL = "https://yas.nic.in/latest-news-archives";

// Axios Instance with Retry and SSL bypass
const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const client = axios.create({
    httpsAgent,
    timeout: 20000 // 20 seconds
});

axiosRetry(client, { 
    retries: 3,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) => {
        return axiosRetry.isNetworkOrIdempotentRequestError(error) || error.code === 'ECONNABORTED';
    }
});

// Helper: Categorize
function categorize(title) {
    const t = title.toLowerCase();
    if (['award', 'awardees', 'award nominations'].some(w => t.includes(w))) return "Award";
    if (['application', 'apply', 'portal', 'inviting'].some(w => t.includes(w))) return "Application";
    if (['press', 'budget', 'allocation', 'press note', 'press release'].some(w => t.includes(w))) return "Press Release";
    if (['tender', 'notice', 'circular', 'selection', 'trials'].some(w => t.includes(w))) return "Notice";
    return "General";
}

// Scrape Months
async function scrapeYasArchiveMonths() {
    const cacheKey = 'months';
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const months = [];
    try {
        console.log(`Scraping archive list from ${YAS_ARCHIVE_URL}`);
        const { data } = await client.get(YAS_ARCHIVE_URL);
        const $ = cheerio.load(data);

        const links = $('.item-list ul.views-summary li a');
        const currentDate = new Date();

        links.each((i, el) => {
            const text = $(el).text().trim();
            const href = $(el).attr('href');
            
            if (href) {
                const fullUrl = new URL(href, YAS_ARCHIVE_URL).toString();
                const monthId = href.split('/').pop();

                // Parse date "October 2025"
                const monthDate = new Date(text);
                
                // Check if valid date and <= current date
                if (!isNaN(monthDate) && monthDate <= currentDate) {
                    months.push({
                        label: text,
                        id: monthId,
                        url: fullUrl,
                        dateObj: monthDate
                    });
                } else if (isNaN(monthDate)) {
                    // Fallback if date parsing fails
                    console.warn(`Could not parse month: ${text}`);
                    months.push({ label: text, id: monthId, url: fullUrl });
                }
            }
        });

        cache.set(cacheKey, months, 3600); // 1 hour
    } catch (error) {
        console.error("Failed to scrape archive list:", error.message);
    }
    return months;
}

// Scrape Items
async function scrapeYasMonthItems(monthUrl, monthId) {
    const cacheKey = `items_${monthId}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const items = [];
    try {
        console.log(`Scraping items from ${monthUrl}`);
        const { data } = await client.get(monthUrl);
        const $ = cheerio.load(data);

        const rows = $('table.views-table tr');

        rows.each((i, el) => {
            // Skip header
            if ($(el).find('th').length > 0) return;

            const titleCol = $(el).find('.views-field-title');
            const dateCol = $(el).find('.views-field-field-start-date');
            const attachedCol = $(el).find('.views-field-field-attached');

            if (titleCol.length > 0) {
                const title = titleCol.text().trim();
                let href = titleCol.find('a').attr('href');

                if (!href && attachedCol.length > 0) {
                    href = attachedCol.find('a').attr('href');
                }

                const fullUrl = href ? new URL(href, monthUrl).toString() : '#';
                const dateText = dateCol.length > 0 ? dateCol.text().trim() : '';

                items.push({
                    title,
                    url: fullUrl,
                    date_raw: dateText,
                    category: categorize(title),
                    site: "YAS Archive"
                });
            }
        });

        cache.set(cacheKey, items, 600); // 10 minutes
    } catch (error) {
        console.error(`Failed to scrape items from ${monthUrl}:`, error.message);
    }
    return items;
}

// Route to get announcements
router.get('/', async (req, res) => {
    try {
        const months = await scrapeYasArchiveMonths();
        
        if (!months || months.length === 0) {
            return res.json({ items: [], months: [], selected_month: null, current_month_label: '', error: "Could not fetch archives." });
        }

        let selectedMonthId = req.query.month;
        let selectedMonthObj = months.find(m => m.id === selectedMonthId);

        if (!selectedMonthObj) {
            selectedMonthObj = months[0];
            selectedMonthId = selectedMonthObj.id;
        }

        const items = await scrapeYasMonthItems(selectedMonthObj.url, selectedMonthId);

        res.json({
            items,
            months,
            selected_month: selectedMonthId,
            current_month_label: selectedMonthObj.label
        });
    } catch (error) {
        console.error("Error in announcements route:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// Route to refresh cache
router.get('/refresh', (req, res) => {
    cache.flushAll();
    res.json({ message: "Cache cleared" });
});

module.exports = router;
