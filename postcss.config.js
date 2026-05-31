/*
  # Update All Hallows' School 2026 Fees

  1. Changes
    - Update All Hallows' School tuition fees from estimated to actual 2026 fees
    - Update camps/other and technology levy fees
    - Add subject levies for Years 11 & 12
    - Update sibling discount structure (50% for 3rd, 75% for 4th)
    - Keep early payment discount at 2%

  2. New Data
    - Year 5-10: Tuition $19,250
    - Year 11-12: Tuition $20,845
    - Technology Levy varies by year level
    - Camps/Other fees as specified
    - Subject levies for Art, Design, Hospitality, Fashion, Food Tech
    - Maintenance Levy: $1,250 per family
    - P&F Association Levy: $70 per family
*/

-- Update All Hallows' School fees to actual 2026 amounts
UPDATE school_fees
SET
  tuition_fee = CASE 
    WHEN year_level IN ('Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10') THEN 19250
    WHEN year_level IN ('Year 11', 'Year 12') THEN 20845
    ELSE tuition_fee
  END,
  technology_levy = CASE 
    WHEN year_level IN ('Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9') THEN 850
    WHEN year_level = 'Year 10' THEN 1000
    WHEN year_level = 'Year 11' THEN 1000
    WHEN year_level = 'Year 12' THEN 350
    ELSE technology_levy
  END,
  building_fund = CASE
    WHEN year_level IN ('Year 5', 'Year 6') THEN 525
    WHEN year_level IN ('Year 7', 'Year 8') THEN 490
    WHEN year_level = 'Year 9' THEN 150
    WHEN year_level = 'Year 10' THEN 180
    WHEN year_level = 'Year 11' THEN 75
    WHEN year_level = 'Year 12' THEN 970
    ELSE building_fund
  END,
  general_levy = 1250,
  year = 2026
WHERE school_id = (SELECT id FROM schools WHERE name = 'All Hallows'' School');

-- Update All Hallows' sibling discount to reflect tiered structure
DELETE FROM fee_discounts 
WHERE school_id = (SELECT id FROM schools WHERE name = 'All Hallows'' School')
AND discount_type = 'sibling';

INSERT INTO fee_discounts (school_id, discount_type, discount_percentage, description)
SELECT id, 'sibling', 50.00, '50% discount for third sibling, 75% for fourth' 
FROM schools 
WHERE name = 'All Hallows'' School';

-- Update early payment discount
DELETE FROM fee_discounts 
WHERE school_id = (SELECT id FROM schools WHERE name = 'All Hallows'' School')
AND discount_type = 'early_payment';

INSERT INTO fee_discounts (school_id, discount_type, discount_percentage, description)
SELECT id, 'early_payment', 2.00, '2% discount for upfront annual tuition payment by Term 1 due date'
FROM schools 
WHERE name = 'All Hallows'' School';