/**
 * Browser automation helper using Playwright
 * Usage: node browser.js <command> [args]
 *
 * Commands:
 *   open <url>              - Open URL and get page info
 *   screenshot <url> [path] - Take screenshot
 *   pdf <url> <path>        - Save page as PDF
 *   text <url> [selector]   - Get text content
 *   click <url> <selector>  - Click element
 *   fill <url> <selector> <value> - Fill input
 */

const { chromium } = require('playwright');

async function main() {
    const args = process.argv.slice(2);
    const command = args[0];

    if (!command) {
        console.log('Usage: node browser.js <command> [args]');
        console.log('Commands: open, screenshot, pdf, text, click, fill');
        process.exit(1);
    }

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    try {
        switch (command) {
            case 'open': {
                const url = args[1] || 'https://example.com';
                await page.goto(url);
                console.log('URL:', page.url());
                console.log('Title:', await page.title());
                break;
            }

            case 'screenshot': {
                const url = args[1] || 'https://example.com';
                const path = args[2] || 'screenshot.png';
                await page.goto(url);
                await page.screenshot({ path, fullPage: true });
                console.log('Screenshot saved:', path);
                break;
            }

            case 'pdf': {
                const url = args[1];
                const path = args[2] || 'page.pdf';
                if (!url) {
                    console.error('Usage: node browser.js pdf <url> [path]');
                    process.exit(1);
                }
                await page.goto(url);
                await page.pdf({ path, format: 'A4' });
                console.log('PDF saved:', path);
                break;
            }

            case 'text': {
                const url = args[1];
                const selector = args[2] || 'body';
                if (!url) {
                    console.error('Usage: node browser.js text <url> [selector]');
                    process.exit(1);
                }
                await page.goto(url);
                const text = await page.locator(selector).textContent();
                console.log(text);
                break;
            }

            case 'click': {
                const url = args[1];
                const selector = args[2];
                if (!url || !selector) {
                    console.error('Usage: node browser.js click <url> <selector>');
                    process.exit(1);
                }
                await page.goto(url);
                await page.click(selector);
                console.log('Clicked:', selector);
                console.log('Current URL:', page.url());
                break;
            }

            case 'fill': {
                const url = args[1];
                const selector = args[2];
                const value = args[3];
                if (!url || !selector || !value) {
                    console.error('Usage: node browser.js fill <url> <selector> <value>');
                    process.exit(1);
                }
                await page.goto(url);
                await page.fill(selector, value);
                console.log('Filled:', selector, 'with:', value);
                break;
            }

            default:
                console.error('Unknown command:', command);
                process.exit(1);
        }
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    } finally {
        await browser.close();
    }
}

main();
