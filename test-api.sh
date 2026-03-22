#!/usr/bin/env bash
# Test script for Fastify server with JSON-RPC schema validation

set -e

BASE_URL="http://localhost:3000"

echo "========================================"
echo "Fastify JSON-RPC Server Test Suite"
echo "========================================"

# Test 1: Health check
echo -e "\n[1] Health Check (GET /health)"
curl -s $BASE_URL/health | jq . && echo "✅ PASS" || echo "❌ FAIL"

# Test 2: Valid initialize request
echo -e "\n[2] Valid Initialize Request"
curl -s -X POST $BASE_URL/rpc \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize"}' | jq . && echo "✅ PASS" || echo "❌ FAIL"

# Test 3: List tools
echo -e "\n[3] List Tools Request"
curl -s -X POST $BASE_URL/rpc \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"list_tools"}' | jq '.result.tools[0]' && echo "✅ PASS" || echo "❌ FAIL"

# Test 4: Call tool
echo -e "\n[4] Call Tool (get_daily_ranks)"
curl -s -X POST $BASE_URL/rpc \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":3,"method":"call_tool","params":{"name":"get_daily_ranks","arguments":{}}}' | jq '.result' && echo "✅ PASS" || echo "❌ FAIL"

# Test 5: Schema validation - missing jsonrpc field
echo -e "\n[5] Schema Validation Test (missing 'jsonrpc')"
curl -s -X POST $BASE_URL/rpc \
  -H "Content-Type: application/json" \
  -d '{"id":1,"method":"initialize"}' | jq '.error' && echo "✅ Correctly rejected" || echo "❌ FAIL"

# Test 6: Schema validation - invalid method
echo -e "\n[6] Schema Validation Test (invalid method)"
curl -s -X POST $BASE_URL/rpc \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"invalid_method"}' | jq '.error' && echo "✅ Correctly rejected" || echo "❌ FAIL"

# Test 7: Schema validation - extra fields (should be rejected)
echo -e "\n[7] Schema Validation Test (extra fields)"
curl -s -X POST $BASE_URL/rpc \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","extra":"field"}' | jq '.error' && echo "✅ Correctly rejected" || echo "❌ FAIL"

# Test 8: Request without ID (ID is optional in JSON-RPC 2.0)
echo -e "\n[8] Request without ID (optional in JSON-RPC 2.0)"
curl -s -X POST $BASE_URL/rpc \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"initialize"}' | jq . && echo "✅ PASS" || echo "❌ FAIL"

echo -e "\n========================================\nTest suite completed!"
