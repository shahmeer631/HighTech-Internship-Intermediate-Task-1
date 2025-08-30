const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
const API_BASE = `${BASE_URL}/api/auth`;

// Test data
const testUser = {
  fullName: 'Test User',
  email: 'test@example.com',
  password: 'TestPass123!',
  confirmPassword: 'TestPass123!'
};

let authToken = '';

// Helper function to make API calls
async function makeRequest(method, endpoint, data = null, token = null) {
  try {
    const config = {
      method,
      url: `${API_BASE}${endpoint}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data || error.message, 
      status: error.response?.status || 500 
    };
  }
}

// Test functions
async function testHealthCheck() {
  console.log('\n🔍 Testing Health Check...');
  const result = await makeRequest('GET', '/health');
  if (result.success) {
    console.log('✅ Health check passed:', result.data.message);
  } else {
    console.log('❌ Health check failed:', result.error);
  }
  return result.success;
}

async function testRegistration() {
  console.log('\n📝 Testing User Registration...');
  const result = await makeRequest('POST', '/register', testUser);
  if (result.success) {
    console.log('✅ Registration successful:', result.data.message);
  } else {
    console.log('❌ Registration failed:', result.error);
  }
  return result.success;
}

async function testLogin() {
  console.log('\n🔐 Testing User Login...');
  const result = await makeRequest('POST', '/login', {
    email: testUser.email,
    password: testUser.password,
    rememberMe: false
  });
  
  if (result.success) {
    authToken = result.data.token;
    console.log('✅ Login successful:', result.data.message);
    console.log('🔑 Token received:', authToken.substring(0, 20) + '...');
  } else {
    console.log('❌ Login failed:', result.error);
  }
  return result.success;
}

async function testProfileAccess() {
  console.log('\n👤 Testing Profile Access...');
  const result = await makeRequest('GET', '/profile', null, authToken);
  if (result.success) {
    console.log('✅ Profile access successful');
    console.log('   User:', result.data.user.fullName);
    console.log('   Email:', result.data.user.email);
  } else {
    console.log('❌ Profile access failed:', result.error);
  }
  return result.success;
}

async function testAuthCheck() {
  console.log('\n🔍 Testing Authentication Check...');
  const result = await makeRequest('GET', '/check-auth', null, authToken);
  if (result.success) {
    console.log('✅ Auth check successful:', result.data.authenticated);
  } else {
    console.log('❌ Auth check failed:', result.error);
  }
  return result.success;
}

async function testLogout() {
  console.log('\n🚪 Testing User Logout...');
  const result = await makeRequest('POST', '/logout', null, authToken);
  if (result.success) {
    console.log('✅ Logout successful:', result.data.message);
    authToken = '';
  } else {
    console.log('❌ Logout failed:', result.error);
  }
  return result.success;
}

async function testProtectedEndpointWithoutToken() {
  console.log('\n🚫 Testing Protected Endpoint Without Token...');
  const result = await makeRequest('GET', '/profile');
  if (!result.success && result.status === 401) {
    console.log('✅ Correctly rejected unauthorized access');
  } else {
    console.log('❌ Should have rejected unauthorized access');
  }
  return !result.success;
}

async function testPasswordResetRequest() {
  console.log('\n🔑 Testing Password Reset Request...');
  const result = await makeRequest('POST', '/forgot-password', {
    email: testUser.email
  });
  if (result.success) {
    console.log('✅ Password reset request successful:', result.data.message);
  } else {
    console.log('❌ Password reset request failed:', result.error);
  }
  return result.success;
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting Authentication System Tests...');
  console.log('==========================================');

  const tests = [
    { name: 'Health Check', fn: testHealthCheck },
    { name: 'User Registration', fn: testRegistration },
    { name: 'User Login', fn: testLogin },
    { name: 'Profile Access', fn: testProfileAccess },
    { name: 'Authentication Check', fn: testAuthCheck },
    { name: 'Password Reset Request', fn: testPasswordResetRequest },
    { name: 'User Logout', fn: testLogout },
    { name: 'Protected Endpoint Without Token', fn: testProtectedEndpointWithoutToken }
  ];

  let passedTests = 0;
  let totalTests = tests.length;

  for (const test of tests) {
    try {
      const result = await test.fn();
      if (result) passedTests++;
    } catch (error) {
      console.log(`❌ ${test.name} failed with error:`, error.message);
    }
  }

  console.log('\n==========================================');
  console.log(`📊 Test Results: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! The authentication system is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Please check the system configuration.');
  }

  console.log('\n💡 Note: Email verification tests require proper email configuration.');
  console.log('   Check your .env file for EMAIL_* settings.');
}

// Error handling for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  runTests,
  makeRequest,
  testUser
};
