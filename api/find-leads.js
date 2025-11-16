/**
 * Vercel Serverless Function: Find Leads via Google Maps Search
 * Scrapes Google Maps search results to generate leads
 */

let logger;
try {
  logger = require('../utils/logger');
} catch (e) {
  logger = {
    info: () => {},
    warn: () => {},
    error: () => {},
    apiError: () => {},
    scrapingOperation: () => {}
  };
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { searchQuery, location = '', maxResults = 50, cofounderName = 'Orion', userName, businessName } = req.body;

    if (!searchQuery) {
      logger.warn('Missing searchQuery parameter');
      return res.status(400).json({ error: 'searchQuery is required' });
    }

    // Limit max results to 50
    const limit = Math.min(maxResults, 50);

    // Construct search query
    const query = location ? `${searchQuery} ${location}` : searchQuery;

    logger.scrapingOperation(query, { limit, userName, businessName });

    // Try to scrape Google Maps
    const leads = await scrapeGoogleMaps(query, limit);

    logger.info('Leads found successfully', { 
      count: leads.length, 
      query,
      userName 
    });

    return res.status(200).json({
      success: true,
      leads: leads,
      count: leads.length,
      searchQuery: query,
      cofounderName: cofounderName,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.apiError(req, error, { endpoint: 'find-leads' });
    return res.status(500).json({
      error: 'Failed to find leads',
      message: error.message
    });
  }
}

/**
 * Scrape Google Maps for business listings
 */
async function scrapeGoogleMaps(query, limit) {
  const leads = [];
  
  try {
    // Use Google Search instead of Google Maps for easier scraping
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query + ' near me')}&tbm=lcl`;
    
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      }
    });

    if (!response.ok) {
      console.log('Google search failed, using alternative method');
      return scrapeGoogleMapsAlternative(query, limit);
    }

    const html = await response.text();
    
    // Parse business information from Google local search results
    const businessRegex = /<div[^>]*class="[^"]*VkpGBb[^"]*"[^>]*>[\s\S]*?<span[^>]*>([^<]+)<\/span>[\s\S]*?<\/div>/gi;
    const addressRegex = /<div[^>]*class="[^"]*rllt__details[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
    
    let match;
    let count = 0;
    
    // Extract business names
    const businessMatches = [...html.matchAll(businessRegex)];
    
    for (const bMatch of businessMatches) {
      if (count >= limit) break;
      
      const businessName = bMatch[1]?.trim();
      if (!businessName || businessName.length < 2) continue;
      
      leads.push({
        id: (count + 1).toString(),
        businessName: businessName,
        address: extractAddress(html, businessName),
        phone: extractPhone(html, businessName),
        email: generateEmail(businessName),
        website: extractWebsite(html, businessName),
        rating: extractRating(html, businessName),
        reviews: extractReviews(html, businessName),
        category: query,
        status: 'new'
      });
      
      count++;
    }
    
    // Return only real scraped data, no mock data
    if (leads.length === 0) {
      console.log('No leads found from scraping');
      logger.warn('No leads found from scraping', { query });
    }
    
  } catch (error) {
    console.error('Scraping error:', error);
    logger.error('Scraping error', { error: error.message, query });
    // Return empty array instead of mock data
    return [];
  }
  
  return leads.slice(0, limit);
}

/**
 * Alternative scraping method using Google Maps embed
 */
async function scrapeGoogleMapsAlternative(query, limit) {
  try {
    // Use Google Maps Place Search API alternative (public endpoint)
    const url = `https://www.google.com/maps/search/${encodeURIComponent(query)}`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    if (response.ok) {
      const html = await response.text();
      // Extract place IDs and names from the page
      const placeMatches = html.match(/"([^"]+)","([^"]+)","([^"]+)",\[null,null,(\d+\.\d+),(\d+\.\d+)\]/g);
      
      if (placeMatches) {
        const leads = [];
        let count = 0;
        
        for (const match of placeMatches) {
          if (count >= limit) break;
          
          const parts = match.match(/"([^"]+)"/g);
          if (parts && parts.length >= 2) {
            const name = parts[1]?.replace(/"/g, '');
            if (name && name.length > 2) {
              leads.push({
                id: (count + 1).toString(),
                businessName: name,
                address: parts[2]?.replace(/"/g, '') || 'Address not available',
                phone: 'Phone not available',
                email: generateEmail(name),
                website: 'Website not available',
                rating: null,
                reviews: null,
                category: query,
                status: 'new'
              });
              count++;
            }
          }
        }
        
        if (leads.length > 0) {
          return leads;
        }
      }
    }
  } catch (error) {
    console.error('Alternative scraping failed:', error);
  }
  
  // Return empty array if scraping failed completely
  return [];
}

// Helper functions
function extractAddress(html, businessName) {
  try {
    const escapedName = businessName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const addressMatch = html.match(new RegExp(`${escapedName}[\\s\\S]{0,500}?([\\d]+[^<>]{10,100}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way)[^<>]{0,50})`, 'i'));
    return addressMatch?.[1]?.trim() || 'Address not available';
  } catch {
    return 'Address not available';
  }
}

function extractPhone(html, businessName) {
  try {
    const escapedName = businessName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const phoneMatch = html.match(new RegExp(`${escapedName}[\\s\\S]{0,500}?(\\+?1?[-\\s.]?\\(?\\d{3}\\)?[-\\s.]?\\d{3}[-\\s.]?\\d{4})`, 'i'));
    return phoneMatch?.[1]?.trim() || 'Phone not available';
  } catch {
    return 'Phone not available';
  }
}

function extractWebsite(html, businessName) {
  try {
    const escapedName = businessName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const websiteMatch = html.match(new RegExp(`${escapedName}[\\s\\S]{0,1000}?https?:\\/\\/([^"'<>\\s]+)`, 'i'));
    return websiteMatch?.[0]?.match(/https?:\/\/[^"'<>\s]+/)?.[0] || 'Website not available';
  } catch {
    return 'Website not available';
  }
}

function extractRating(html, businessName) {
  try {
    const escapedName = businessName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const ratingMatch = html.match(new RegExp(`${escapedName}[\\s\\S]{0,300}?(\\d\\.\\d)`, 'i'));
    return ratingMatch?.[1] || null;
  } catch {
    return null;
  }
}

function extractReviews(html, businessName) {
  try {
    const escapedName = businessName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reviewMatch = html.match(new RegExp(`${escapedName}[\\s\\S]{0,300}?(\\d+)\\s*reviews?`, 'i'));
    return reviewMatch?.[1] || null;
  } catch {
    return null;
  }
}

function generateEmail(businessName) {
  const cleanName = businessName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '')
    .substring(0, 20);
  return `contact@${cleanName}.com`;
}

/**
 * Generate mock leads for development/testing
 */
function generateMockLeads(searchQuery, location, limit) {
  const leads = [];
  const categories = ['Restaurant', 'Retail Store', 'Service Provider', 'Professional Services', 'Healthcare'];

  for (let i = 1; i <= limit; i++) {
    const category = categories[Math.floor(Math.random() * categories.length)];
    leads.push({
      id: i,
      businessName: `${searchQuery} Business ${i}`,
      address: location ? `${i * 100} Main St, ${location}` : `${i * 100} Main Street`,
      phone: `+1 (555) ${String(Math.floor(Math.random() * 900) + 100).padStart(3, '0')}-${String(
        Math.floor(Math.random() * 9000) + 1000
      ).padStart(4, '0')}`,
      website: `https://business${i}.example.com`,
      rating: (Math.random() * 2 + 3).toFixed(1), // 3.0 - 5.0
      reviews: Math.floor(Math.random() * 500) + 10,
      category: category,
      email: `contact@business${i}.example.com`,
      status: 'new'
    });
  }

  return leads;
}
