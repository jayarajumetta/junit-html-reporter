const fs = require('fs');
const path = require('path');
const xml2js = require('xml2js');

// Initialize XML parser
const parser = new xml2js.Parser();

// Function to replace placeholders in the HTML template
function populateTemplate(template, values) {
  let output = template;
  for (const [key, value] of Object.entries(values)) {
    const regex = new RegExp(`{{${key}}}`, 'g');
    output = output.replace(regex, value || 'N/A');
  }
  return output;
}

// Generates HTML for test cases
function generateTestCasesHTML(testCases) {
  return testCases
    .map((test) => {
      let status = 'Passed';
      let statusClass = 'passed';
      if (test.failure) {
        status = 'Failed';
        statusClass = 'failed';
      } else if (test.skipped) {
        status = 'Skipped';
        statusClass = 'skipped';
      }

      return `
        <tr class="${statusClass}">
          <td style="text-align: left;">${test.$.name}</td>
          <td class="${statusClass}" style="text-align: center;">${status}</td>
          <td style="text-align: right;">${parseFloat(test.$.time || 0).toFixed(2)}s</td>
        </tr>
      `;
    })
    .join('');
}

// Generates HTML for each suite with test cases
function generateSuiteHTML(suite) {
  const suiteName = suite.$.name || 'Unnamed Suite';
  const testCasesHTML = generateTestCasesHTML(suite.testcase);

  return `
    <div class="suite-title">📂 Suite: ${suiteName}</div>
    <table>
      <tr>
        <th style="width: 50%; text-align: left;">Test Case</th>
        <th style="width: 25%;">Status</th>
        <th style="width: 25%;">Duration</th>
      </tr>
      ${testCasesHTML}
    </table>
  `;
}

// Main function to generate the report
async function generateReport(filePath, reportTitle, outputPath, excludedTests) {
  try {
    // Convert excluded tests into an array
    const excludedTestsArray = Array.isArray(excludedTests)
      ? excludedTests
      : excludedTests
      ? excludedTests.split(',').map((test) => test.trim())
      : [];

    // Read and parse XML file
    const xmlData = fs.readFileSync(filePath, 'utf-8');
    const result = await parser.parseStringPromise(xmlData);

    // Load the HTML template
    const templatePath = path.join(__dirname, '../templates/reportTemplate.html');
    let htmlTemplate = fs.readFileSync(templatePath, 'utf-8');

    // Extract test suites
    let testSuites = result.testsuites?.testsuite || [];
    if (!Array.isArray(testSuites)) testSuites = [testSuites]; // Handle single suite cases

    let passedCount = 0,
      failedCount = 0,
      skippedCount = 0;

    // Filter out excluded tests and empty test suites
    testSuites = testSuites
      .map((suite) => {
        if (!suite.testcase) return null;

        // Convert single test case into an array if necessary
        if (!Array.isArray(suite.testcase)) suite.testcase = [suite.testcase];

        suite.testcase = suite.testcase.filter(
          (test) => !excludedTestsArray.includes(test.$.name)
        );

        if (suite.testcase.length === 0) return null; // Skip empty suites

        suite.hasFailure = false;
        suite.testcase.forEach((test) => {
          if (test.failure) {
            failedCount++;
            suite.hasFailure = true;
          } else if (test.skipped) {
            skippedCount++;
          } else {
            passedCount++;
          }
        });

        return suite;
      })
      .filter(Boolean); // Remove null values (empty suites)

    // Sort suites: Failed first, then passed
    testSuites.sort((a, b) => (b.hasFailure ? 1 : 0) - (a.hasFailure ? 1 : 0));

    // Generate HTML for suites dynamically
    let suitesHTML = testSuites.map((suite) => generateSuiteHTML(suite)).join('');

    // Populate the HTML template with real values
    const finalReport = populateTemplate(htmlTemplate, {
      TITLE: reportTitle,
      TOTAL_PASSED: passedCount,
      TOTAL_FAILED: failedCount,
      TOTAL_SKIPPED: skippedCount,
      SUITE_RESULTS: suitesHTML,
    });

    // Write to the output HTML file
    fs.writeFileSync(outputPath, finalReport);
    console.log(`✅ HTML report generated successfully at: ${outputPath}`);
  } catch (err) {
    console.error('❌ Error generating report:', err);
  }
}

// Export function for use in index.js
module.exports = { generateReport };
