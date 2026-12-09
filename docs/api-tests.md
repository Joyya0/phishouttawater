# API Tests 

I ran these for the gateway on port 3000 after 'npm run seed', logged in as 'demo' / 'demo1234'

Test 1: Saving a Scan
Request: POST /api/analyze with a short email(phisshing)
Expected: 200 and saved: true
Actual: 200, saved: true, and a scanID came  back  to me
Result: Passed

Test 2: List  my History
Request: GET /api/history
Expected: Got 200 with the scans, newest first
Actual: 200, 11 scans, and the one from the Test 1 was at the top
Result: Passed

Test 3: Get One Scan
Request: Get /api/history/{id} with the scanID from Test 1
Expected: 200 with the scan
Actual: 200, same id, risk level and indicators as Test 1
Result: Passed

Test 4: Deleting a Scan
Request: DELETE /api/history{id} for the same scan
Expected: 204
Actual: 204 with an empty body
Result: Passed

Test 5: Retrieve the Deleted Scan
Request: Get /api/history{id} again 
Expected: 404
Actual 404, {"error":"Scan '...' was not found."}
Result: Passed

Test 6: Empty Message
Request: POST /api/analuze with {"message:""}
Expected:400
Actual: 400, {"error::"message is required"}
Resulted: Passed

Test 7: Broken JSON
Request: POST /api/analuze witht eh body {bad}
Expected: 400
Actual 400, {"error":"Invalid JSON"}
Result: Passed

Test 8: Skipping the API key
Request GET http://127.0.0.1:4001/scans directly,  with no x-api-key header
Expected: 401
Actual:401, {"error":"Invalid or missing API key"}
Result: Passed

Test 9: History Service Down
Request: stop the scan history service, then GET /api/history
Expected: 502
Actual: 502, {"error":"Backend service unavailable"}
Result: Passed

