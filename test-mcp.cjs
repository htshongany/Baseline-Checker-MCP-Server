#!/usr/bin/env node

/**
 * Test script for MCP server integration
 */

const { spawn } = require('child_process');
const path = require('path');

const serverPath = path.join(__dirname, 'dist', 'index.js');

console.log('🧪 Testing Baseline Checker MCP Server...');
console.log(`📁 Server path: ${serverPath}`);

// Test 1: Server starts correctly
console.log('\n1️⃣ Testing server startup...');
const server = spawn('node', [serverPath], {
  stdio: ['pipe', 'pipe', 'pipe']
});

let output = '';
let errorOutput = '';

server.stdout.on('data', (data) => {
  output += data.toString();
});

server.stderr.on('data', (data) => {
  errorOutput += data.toString();
});

// Send MCP initialization
setTimeout(() => {
  console.log('📤 Sending MCP list tools request...');
  
  const listToolsRequest = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list"
  };
  
  server.stdin.write(JSON.stringify(listToolsRequest) + '\n');
}, 1000);

// Test 2: Check response
setTimeout(() => {
  console.log('\n2️⃣ Server output:');
  console.log('STDERR:', errorOutput);
  console.log('STDOUT:', output);
  
  if (errorOutput.includes('Baseline Checker MCP Server started')) {
    console.log('✅ Server started successfully!');
  } else {
    console.log('❌ Server startup failed');
  }
  
  server.kill();
  
  console.log('\n🎉 Test completed!');
  console.log('\n📋 Next steps:');
  console.log('1. Restart Kiro to reload MCP configuration');
  console.log('2. Try: "Analyze this code for Baseline compatibility: const x = 1;"');
  console.log('3. Check MCP Server view in Kiro feature panel');
  
}, 3000);

server.on('error', (err) => {
  console.error('❌ Server error:', err);
});