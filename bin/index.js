#!/usr/bin/env node

const path = require("path");
const { generateReport } = require("../lib/generateReport");

// Read command-line arguments
const args = process.argv.slice(2);
if (args.length < 2) {
  console.error("Usage: junit-html-reporter <xml-path> <report-title> [output-path] [excluded-tests]");
  process.exit(1);
}

const xmlPath = path.resolve(args[0]);
const reportTitle = args[1];
const outputPath = args[2] ? path.resolve(args[2]) : "report.html";
const excludedTests = args[3] || "";

// Call the report generator
generateReport(xmlPath, reportTitle, outputPath, excludedTests);
