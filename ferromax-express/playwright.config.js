
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({

    testDir: './tests/e2e',

    fullyParallel: false,

    workers: 1,

    retries: 0,

    timeout: 60000,

    expect: {
        timeout: 10000
    },

    outputDir: './tests/reports/playwright-results',

    reporter: [
        ['list'],
        ['html', {
            outputFolder: './tests/reports/playwright-html',
            open: 'never'
        }],
        ['json', {
            outputFile: './tests/reports/playwright-resultados.json'
        }]
    ],

    use: {
        baseURL: 'http://localhost:3000',

        headless: true,

        screenshot: 'on',

        video: 'on',

        trace: 'on',

        viewport: {
            width: 1366,
            height: 768
        }
    },

    projects: [
        {
            name: 'Chromium',
            use: {
                ...devices['Desktop Chrome']
            }
        }
    ]
});
