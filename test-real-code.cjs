#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

const serverPath = path.join(__dirname, 'dist', 'index.js');

console.log('🧪 Testing with real code...');

const testCode = `<!DOCTYPE html>
<html>
<head>
  <style>
    /* Non-baseline: Anchor positioning */
    .anchor {
      anchor-name: --my-anchor;
    }
    
    .positioned {
      position: absolute;
      position-anchor: --my-anchor;
      top: anchor(bottom);
    }
    
    /* Non-baseline: Container queries */
    .container {
      container-type: inline-size;
    }
    
    @container (min-width: 400px) {
      .card { flex-direction: row; }
    }
    
    /* Non-baseline: Backdrop filter */
    .modal {
      backdrop-filter: blur(10px);
    }
    
    /* Deprecated: CSS filter */
    .old-filter {
      filter: alpha(opacity=50);
    }
  </style>
</head>
<body>
  <!-- Non-baseline: Popover API -->
  <button popovertarget="my-popover">Show Popover</button>
  <div id="my-popover" popover>
    <p>This is a popover!</p>
  </div>
  
  <!-- Non-baseline: Dialog element -->
  <dialog id="my-dialog">
    <p>This is a dialog</p>
    <button onclick="this.closest('dialog').close()">Close</button>
  </dialog>
  
  <!-- Deprecated: marquee -->
  <marquee>This is deprecated!</marquee>
  
  <!-- Deprecated: font tag -->
  <font color="red" size="4">Old styling</font>
  
  <script>
    // Non-baseline: View Transitions API
    if (document.startViewTransition) {
      document.startViewTransition(() => {
        // Transition logic
      });
    }
    
    // Non-baseline: Web Share API
    if (navigator.share) {
      navigator.share({
        title: 'Test',
        text: 'Testing web share',
        url: window.location.href
      });
    }
    
    // Non-baseline: Ambient Light Sensor
    if ('AmbientLightSensor' in window) {
      const sensor = new AmbientLightSensor();
      sensor.start();
    }
    
    // Deprecated: document.write
    document.write('<p>This is deprecated!</p>');
    
    // Non-baseline: File System Access API
    if (window.showOpenFilePicker) {
      window.showOpenFilePicker();
    }
    
    // Baseline features (should work)
    fetch('/api/test')
      .then(response => response.json())
      .then(data => console.log(data));
      
    const observer = new IntersectionObserver(() => {});
  </script>
</body>
</html>`;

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

setTimeout(() => {
  const request = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name: "check_baseline",
      arguments: {
        code: testCode
      }
    }
  };

  console.log('📤 Sending code analysis request...');
  server.stdin.write(JSON.stringify(request) + '\n');
}, 1000);

setTimeout(() => {
  console.log('\n📊 Server logs:');
  console.log(errorOutput);

  if (output) {
    try {
      const response = JSON.parse(output);
      if (response.result && response.result.content) {
        console.log('\n✅ Analysis result:');
        console.log('='.repeat(50));
        console.log(response.result.content[0].text);
        console.log('='.repeat(50));
      } else if (response.error) {
        console.log('\n❌ Error in response:');
        console.log(response.error);
      } else {
        console.log('\n❓ Unexpected response format:');
        console.log(JSON.stringify(response, null, 2));
      }
    } catch (e) {
      console.log('\n❌ Failed to parse JSON response:');
      console.log('Error:', e.message);
      console.log('Raw output:', output);
    }
  } else {
    console.log('\n❌ No output received');
  }

  server.kill();
}, 3000);