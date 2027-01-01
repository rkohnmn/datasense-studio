const assert = require('node:assert/strict');
const engine = require('../compass/compass_engine.js');

assert.equal(engine.parseNumericToken('1,234').isNumeric, true);
assert.equal(engine.parseNumericToken('1,234').value, 1234);
assert.equal(engine.parseNumericToken('1,234.56').value, 1234.56);
assert.equal(engine.parseNumericToken('1,23').isNumeric, false, 'European decimal commas must not become 123');
assert.equal(engine.parseNumericToken('1,2').isNumeric, false);
assert.equal(engine.parseNumericToken('12,34.5').isNumeric, false);
assert.equal(engine.parseNumericToken('12,3456').isNumeric, false);

const commaAmount = engine.parseDatasetInput('id,amount\n1,"1,23"\n2,"1,234"\n3,10\n4,11\n5,12');
assert.equal(engine.parseNumericToken(commaAmount.rows[0].amount).isNumeric, false);
assert.equal(engine.parseNumericToken(commaAmount.rows[1].amount).value, 1234);

const yearProfile = engine.analyzeDataset(
  'year,gdp\n1999,1\n2000,2\n9999,3\n2001,4\n2002,5\n2003,6',
  { primaryVar: 'gdp' }
);
const year = yearProfile.profiles.find(p => p.name === 'year');
assert.equal(year.missingCount, 0, '9999 is a legitimate year/count/id and must not be treated as missing');
assert.equal(year.diagnostics.sentinelCount, 0);
assert.notEqual(yearProfile.readiness.status, 'CLEANING_REQUIRED');

const cleanedYears = engine.executeDataMendCleaning(
  engine.parseDatasetInput('year,value\n1999,1\n9999,2\n2001,3\n-999,4'),
  { recodeSentinels: true, deduplicateRows: false }
);
assert.equal(cleanedYears.dataset.rows[1].year, '9999');
assert.equal(cleanedYears.dataset.rows[3].year, '');
assert.equal(cleanedYears.auditSummary.sentinelsRecoded, 1);

const cleanedTimes = engine.executeDataMendCleaning(
  engine.parseDatasetInput('ts,value\n2026-01-02T12:30:00Z,1\n2026-01-03 08:00:00,2\n01/04/2026,3'),
  {
    repairInvalidDates: true,
    deduplicateRows: false,
    recodeSentinels: false,
    stripNumericUnits: false,
    normalizeCategoryStrings: false
  }
);
assert.equal(cleanedTimes.dataset.rows[0].ts, '2026-01-02T12:30:00Z');
assert.equal(cleanedTimes.dataset.rows[1].ts, '2026-01-03T08:00:00Z');
assert.equal(cleanedTimes.dataset.rows[2].ts, '2026-01-04');

console.log('Correctness regressions: thousands separators, 9999 values, and datetime preservation PASS');
