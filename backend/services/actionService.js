const { chromium } = require('playwright');

class ActionService {
  static async executeAction(actionConfig) {
    const { id, selector, actionType, value, url, options = {} } = actionConfig;
    
    let browser = null;
    let page = null;

    try {
      console.log(`Executing action ${id}: ${actionType} on ${selector}`);

      // Launch browser
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const context = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        userAgent: 'Copilot-Auditor-Action/1.0'
      });

      page = await context.newPage();

      // Navigate to URL if provided
      if (url) {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      }

      // Wait for element to be available
      const element = page.locator(selector);
      await element.waitFor({ timeout: options.timeout || 10000 });

      let result = {};

      // Execute the specific action
      switch (actionType) {
        case 'click':
          await this.executeClick(element, options);
          result = { message: 'Click executed successfully' };
          break;

        case 'type':
          await this.executeType(element, value, options);
          result = { message: 'Text typed successfully', value };
          break;

        case 'select':
          await this.executeSelect(element, value, options);
          result = { message: 'Option selected successfully', value };
          break;

        case 'hover':
          await this.executeHover(element, options);
          result = { message: 'Hover executed successfully' };
          break;

        case 'scroll':
          await this.executeScroll(page, element, options);
          result = { message: 'Scroll executed successfully' };
          break;

        case 'wait':
          await this.executeWait(element, options);
          result = { message: 'Wait completed successfully' };
          break;

        case 'screenshot':
          result = await this.executeScreenshot(page, element, options);
          break;

        default:
          throw new Error(`Unsupported action type: ${actionType}`);
      }

      // Get element info after action
      const elementInfo = await this.getElementInfo(element);
      result.elementInfo = elementInfo;

      return result;

    } catch (error) {
      console.error(`Action execution failed for ${id}:`, error);
      throw new Error(`Failed to execute ${actionType}: ${error.message}`);

    } finally {
      if (page) await page.close();
      if (browser) await browser.close();
    }
  }

  static async executeClick(element, options = {}) {
    const clickOptions = {
      button: options.button || 'left',
      delay: options.delay || 0
    };

    if (options.position) {
      clickOptions.position = options.position;
    }

    await element.click(clickOptions);
  }

  static async executeType(element, value, options = {}) {
    // Clear existing text if specified
    if (options.clear !== false) {
      await element.clear();
    }

    await element.type(value, {
      delay: options.delay || 0
    });
  }

  static async executeSelect(element, value, options = {}) {
    await element.selectOption(value);
  }

  static async executeHover(element, options = {}) {
    const hoverOptions = {};
    
    if (options.position) {
      hoverOptions.position = options.position;
    }

    await element.hover(hoverOptions);
  }

  static async executeScroll(page, element, options = {}) {
    const direction = options.direction || 'down';
    const amount = options.amount || 100;

    if (options.intoView) {
      await element.scrollIntoViewIfNeeded();
    } else {
      // Scroll the page
      const scrollAmount = direction === 'up' ? -amount : amount;
      await page.mouse.wheel(0, scrollAmount);
    }
  }

  static async executeWait(element, options = {}) {
    const state = options.state || 'visible';
    const timeout = options.timeout || 10000;

    await element.waitFor({ state, timeout });
  }

  static async executeScreenshot(page, element, options = {}) {
    const screenshotOptions = {
      fullPage: options.fullPage || false,
      type: options.type || 'png'
    };

    let screenshot;
    if (options.selector || element) {
      // Screenshot of specific element
      const targetElement = element || page.locator(options.selector);
      screenshot = await targetElement.screenshot(screenshotOptions);
    } else {
      // Full page screenshot
      screenshot = await page.screenshot(screenshotOptions);
    }

    // Convert to base64 for easy transmission
    const base64Screenshot = screenshot.toString('base64');
    
    return {
      message: 'Screenshot captured successfully',
      screenshot: `data:image/${screenshotOptions.type};base64,${base64Screenshot}`,
      type: screenshotOptions.type,
      fullPage: screenshotOptions.fullPage
    };
  }

  static async validateSelector(selector, url = null) {
    let browser = null;
    let page = null;

    try {
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const context = await browser.newContext({
        viewport: { width: 1280, height: 720 }
      });

      page = await context.newPage();

      if (url) {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      } else {
        await page.setContent('<html><body><p>Selector validation page</p></body></html>');
      }

      // Check if selector is valid
      const elements = page.locator(selector);
      const count = await elements.count();
      
      let suggestions = [];
      
      if (count === 0) {
        // Try to provide suggestions
        suggestions = await this.generateSelectorSuggestions(page, selector);
      }

      return {
        isValid: count > 0,
        elementCount: count,
        suggestions
      };

    } catch (error) {
      return {
        isValid: false,
        elementCount: 0,
        error: error.message,
        suggestions: []
      };

    } finally {
      if (page) await page.close();
      if (browser) await browser.close();
    }
  }

  static async generateSelectorSuggestions(page, originalSelector) {
    try {
      // Try to find similar selectors
      const suggestions = await page.evaluate((selector) => {
        const suggestions = [];
        
        // Extract parts of the selector for suggestions
        if (selector.includes('#')) {
          const id = selector.match(/#([a-zA-Z0-9_-]+)/);
          if (id) {
            suggestions.push(`[id="${id[1]}"]`);
            suggestions.push(`[id*="${id[1]}"]`);
          }
        }
        
        if (selector.includes('.')) {
          const className = selector.match(/\.([a-zA-Z0-9_-]+)/);
          if (className) {
            suggestions.push(`[class="${className[1]}"]`);
            suggestions.push(`[class*="${className[1]}"]`);
          }
        }
        
        // Common tag suggestions
        const commonTags = ['input', 'button', 'a', 'div', 'span', 'p', 'h1', 'h2', 'h3'];
        for (const tag of commonTags) {
          if (document.querySelector(tag)) {
            suggestions.push(tag);
          }
        }
        
        return suggestions.slice(0, 5); // Limit to 5 suggestions
      }, originalSelector);

      return suggestions;

    } catch (error) {
      return [];
    }
  }

  static async getElementInfo(element) {
    try {
      const info = await element.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return {
          tagName: el.tagName.toLowerCase(),
          text: el.textContent?.trim() || '',
          visible: rect.width > 0 && rect.height > 0,
          bounds: {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height
          },
          attributes: Array.from(el.attributes).reduce((acc, attr) => {
            acc[attr.name] = attr.value;
            return acc;
          }, {})
        };
      });

      return info;

    } catch (error) {
      return { error: 'Could not get element info: ' + error.message };
    }
  }
}

module.exports = ActionService;
