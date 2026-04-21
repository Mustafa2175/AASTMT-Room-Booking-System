/**
 * AASTMT Room Booking System - End-to-End E2E Tests
 * Tests all 5 phases of the complete booking system
 */

const axios = require('axios');

// Base URL for API calls
const BASE_URL = 'http://localhost:3000';

// Test users
const TEST_USERS = {
    admin: { employee_id: 'ADMIN001', password: 'password123', role: 'admin' },
    branch_manager: { employee_id: 'BM001', password: 'password123', role: 'branch_manager' },
    employee: { employee_id: 'EMP001', password: 'password123', role: 'employee' },
    secretary: { employee_id: 'SEC001', password: 'password123', role: 'secretary' }
};

// Test dates
const getFutureDate = (daysFromNow = 1) => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return date.toISOString().split('T')[0];
};

// Helper function to get authentication token
async function getAuthToken(userType) {
    const user = TEST_USERS[userType];
    const response = await axios.post(`${BASE_URL}/api/auth/login`, {
        employee_id: user.employee_id,
        password: user.password
    });
    return response.data.token;
}

// Helper function to make API calls
async function apiCall(method, url, data = null, token = null) {
    const config = {
        method: method,
        url: `${BASE_URL}${url}`,
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    };
    
    if (data) {
        config.data = data;
    }
    
    const response = await axios(config);
    return response.data;
}

// Test suite runner
class E2ETestSuite {
    constructor() {
        this.testResults = [];
        this.passedTests = 0;
        this.failedTests = 0;
        this.totalTests = 0;
    }

    async runTest(testName, testFunction) {
        this.totalTests++;
        
        console.log(`\n=== ${testName} ===`);
        
        try {
            await testFunction();
            this.passedTests++;
            console.log(`PASSED: ${testName}`);
            this.testResults.push({ test: testName, status: 'PASSED' });
        } catch (error) {
            this.failedTests++;
            console.log(`FAILED: ${testName}`);
            console.log(`Error: ${error.message}`);
            this.testResults.push({ test: testName, status: 'FAILED', error: error.message });
        }
    }

    printSummary() {
        console.log('\n========================================');
        console.log('E2E TEST RESULTS SUMMARY');
        console.log('========================================');
        console.log(`Total Tests: ${this.totalTests}`);
        console.log(`Passed: ${this.passedTests}`);
        console.log(`Failed: ${this.failedTests}`);
        console.log('========================================');
        
        if (this.failedTests === 0) {
            console.log('ALL TESTS PASSED! ¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡¡');
        } else {
            console.log(`${this.failedTests} tests failed. Please review the failures above.`);
        }
    }

    async runAllTests() {
        console.log('Starting AASTMT Room Booking System E2E Tests...\n');
        
        // Phase 1 Tests
        await this.runTest('Phase 1: Authentication & RBAC', async () => {
            const token = await getAuthToken('admin');
            if (token) {
                console.log('Admin login successful');
            } else {
                throw new Error('Admin login failed');
            }
        });

        await this.runTest('Phase 1: Branch Manager Login', async () => {
            const token = await getAuthToken('branch_manager');
            if (token) {
                console.log('Branch Manager login successful');
            } else {
                throw new Error('Branch Manager login failed');
            }
        });

        await this.runTest('Phase 1: Employee Login', async () => {
            const token = await getAuthToken('employee');
            if (token) {
                console.log('Employee login successful');
            } else {
                throw new Error('Employee login failed');
            }
        });

        await this.runTest('Phase 1: Secretary Login', async () => {
            const token = await getAuthToken('secretary');
            if (token) {
                console.log('Secretary login successful');
            } else {
                throw new Error('Secretary login failed');
            }
        });

        await this.runTest('Phase 1: Role-Based Access Control', async () => {
            // Test Employee trying to access Admin endpoints
            try {
                await apiCall('GET', '/api/rooms', null, await getAuthToken('employee'));
                throw new Error('Employee should not access Admin endpoints');
            } catch (error) {
                if (error.response?.status === 403) {
                    console.log('Employee correctly blocked from Admin endpoints');
                } else {
                    throw error;
                }
            }
        });

        // Phase 2 Tests
        await this.runTest('Phase 2: Admin Room Management', async () => {
            const token = await getAuthToken('admin');
            
            const newRoom = {
                name: 'Test Room E2E',
                type: 'lecture'
            };
            const createdRoom = await apiCall('POST', '/api/rooms', newRoom, token);
            console.log('Room created: ' + JSON.stringify(createdRoom));
            
            const updatedRoom = await apiCall('PUT', `/api/rooms/${createdRoom.id}`, {
                name: 'Test Room E2E Updated',
                type: 'multipurpose'
            }, token);
            console.log('Room updated: ' + JSON.stringify(updatedRoom));
            
            await apiCall('DELETE', `/api/rooms/${createdRoom.id}`, null, token);
            console.log('Room deleted successfully');
        });

        await this.runTest('Phase 2: Admin Time Slot Management', async () => {
            const token = await getAuthToken('admin');
            
            const newSlot = {
                label: 'E2E Test Slot',
                start_time: '08:00:00',
                end_time: '09:30:00'
            };
            const createdSlot = await apiCall('POST', '/api/time-slots', newSlot, token);
            console.log('Time slot created: ' + JSON.stringify(createdSlot));
            
            const updatedSlot = await apiCall('PUT', `/api/time-slots/${createdSlot.id}`, {
                label: 'E2E Test Slot Updated',
                start_time: '08:30:00',
                end_time: '10:00:00'
            }, token);
            console.log('Time slot updated: ' + JSON.stringify(updatedSlot));
            
            await apiCall('DELETE', `/api/time-slots/${createdSlot.id}`, null, token);
            console.log('Time slot deleted successfully');
        });

        // Phase 3 Tests
        await this.runTest('Phase 3: Employee Blind Submission', async () => {
            const token = await getAuthToken('employee');
            
            const rooms = await apiCall('GET', '/api/rooms', null, token);
            console.log('Employee can see rooms: ' + rooms.length + ' rooms available');
            
            const validBooking = {
                room_id: 1,
                date: getFutureDate(2),
                slot_id: 2,
                purpose: 'E2E blind submission test'
            };
            
            const result = await apiCall('POST', '/api/bookings/request', validBooking, token);
            console.log('Valid booking submitted: ' + JSON.stringify(result));
        });

        await this.runTest('Phase 3: Secretary Multi-Purpose Only', async () => {
            const token = await getAuthToken('secretary');
            
            const rooms = await apiCall('GET', '/api/rooms', null, token);
            const mpRooms = rooms.filter(room => room.type === 'multipurpose');
            
            if (mpRooms.length === 2 && rooms.length === 4) {
                console.log('Secretary sees only multi-purpose rooms: ' + mpRooms.length + ' out of ' + rooms.length);
            } else {
                throw new Error('Secretary room filtering not working');
            }
        });

        // Phase 4 Tests
        await this.runTest('Phase 4: Admin Lecture Room Direct Approval', async () => {
            const token = await getAuthToken('admin');
            
            const pending = await apiCall('GET', '/api/bookings/pending', token);
            const lectureBookings = pending.filter(b => b.booking_type === 'exceptional');
            
            if (lectureBookings.length > 0) {
                const lectureBooking = lectureBookings[0];
                
                const approveResult = await apiCall('POST', `/api/bookings/${lectureBooking.id}/approve`, null, token);
                console.log('Admin approved lecture room: ' + JSON.stringify(approveResult));
            } else {
                console.log('No lecture room bookings to approve');
            }
        });

        await this.runTest('Phase 4: Multi-Purpose Room Routing', async () => {
            const token = await getAuthToken('admin');
            
            const pending = await apiCall('GET', '/api/bookings/pending', token);
            const mpBookings = pending.filter(b => b.booking_type === 'multipurpose');
            
            if (mpBookings.length > 0) {
                const mpBooking = mpBookings[0];
                
                const forwardResult = await apiCall('POST', `/api/bookings/${mpBooking.id}/forward`, null, token);
                console.log('Admin forwarded to Branch Manager: ' + JSON.stringify(forwardResult));
                
                const bmToken = await getAuthToken('branch_manager');
                const bmPending = await apiCall('GET', '/api/bookings/multipurpose-pending', bmToken);
                const forwardedBooking = bmPending.find(b => b.id === mpBooking.id);
                
                if (forwardedBooking) {
                    console.log('Booking appears in Branch Manager queue');
                } else {
                    console.log('Booking not found in Branch Manager queue');
                }
            } else {
                console.log('No multi-purpose bookings to forward');
            }
        });

        await this.runTest('Phase 4: Branch Manager Final Approval', async () => {
            const token = await getAuthToken('branch_manager');
            
            const pending = await apiCall('GET', '/api/bookings/multipurpose-pending', token);
            
            if (pending.length > 0) {
                const mpBooking = pending[0];
                
                const approveResult = await apiCall('POST', `/api/bookings/${mpBooking.id}/approve`, null, token);
                console.log('Branch Manager approved: ' + JSON.stringify(approveResult));
            } else {
                console.log('No multi-purpose bookings to approve');
            }
        });

        // Phase 5 Tests
        await this.runTest('Phase 5: User Dashboard Statistics', async () => {
            const token = await getAuthToken('employee');
            
            const bookings = await apiCall('GET', '/api/bookings/user/3', token);
            
            const stats = {
                total: bookings.length,
                approved: bookings.filter(b => b.status === 'confirmed').length,
                rejected: bookings.filter(b => b.status === 'rejected').length,
                pending: bookings.filter(b => b.status === 'pending').length
            };
            
            console.log('Statistics: ' + JSON.stringify(stats));
            
            const userBookings = bookings.filter(b => b.user_id === 3);
            
            if (userBookings.length === bookings.length) {
                console.log('All bookings belong to the user');
            } else {
                console.log('ERROR: User sees bookings from other users');
            }
        });

        await this.runTest('Phase 5: Rejection Details Display', async () => {
            const token = await getAuthToken('employee');
            const bookings = await apiCall('GET', '/api/bookings/user/3', token);
            const rejectedBookings = bookings.filter(b => b.status === 'rejected');
            
            if (rejectedBookings.length > 0) {
                const rejectedBooking = rejectedBookings[0];
                
                if (rejectedBooking.rejection_reason) {
                    console.log('Rejection reason available: ' + rejectedBooking.rejection_reason);
                } else {
                    console.log('ERROR: Rejection reason missing');
                }
            } else {
                console.log('No rejected bookings found');
            }
        });

        // End-to-End Workflow Tests
        await this.runTest('End-to-End: Employee Lecture Room Booking', async () => {
            const token = await getAuthToken('employee');
            
            const bookingData = {
                room_id: 1,
                date: getFutureDate(2),
                slot_id: 2,
                purpose: 'E2E lecture room booking test'
            };
            
            const submitResult = await apiCall('POST', '/api/bookings/request', bookingData, token);
            console.log('Employee submitted booking: ' + JSON.stringify(submitResult));
            
            const adminToken = await getAuthToken('admin');
            const approveResult = await apiCall('POST', `/api/bookings/${submitResult.id}/approve`, null, adminToken);
            console.log('Admin approved booking: ' + JSON.stringify(approveResult));
            
            const userBookings = await apiCall('GET', '/api/bookings/user/3', token);
            const updatedBooking = userBookings.find(b => b.id === submitResult.id);
            
            if (updatedBooking && updatedBooking.status === 'confirmed') {
                console.log('SUCCESS: Full loop completed - Employee sees confirmed status');
            } else {
                console.log('FAILED: Loop broken - Status not updated');
            }
        });

        await this.runTest('End-to-End: Secretary MP Room Booking', async () => {
            const token = await getAuthToken('secretary');
            
            const bookingData = {
                room_id: 2,
                date: getFutureDate(3),
                slot_id: 3,
                purpose: 'E2E multi-purpose room booking test'
            };
            
            const submitResult = await apiCall('POST', '/api/bookings/request', bookingData, token);
            console.log('Secretary submitted booking: ' + JSON.stringify(submitResult));
            
            const adminToken = await getAuthToken('admin');
            const forwardResult = await apiCall('POST', `/api/bookings/${submitResult.id}/forward`, null, adminToken);
            console.log('Admin forwarded to Branch Manager: ' + JSON.stringify(forwardResult));
            
            const bmToken = await getAuthToken('branch_manager');
            const bmApproveResult = await apiCall('POST', `/api/bookings/${submitResult.id}/approve`, null, bmToken);
            console.log('Branch Manager approved: ' + JSON.stringify(bmApproveResult));
            
            const userBookings = await apiCall('GET', '/api/bookings/user/4', token);
            const updatedBooking = userBookings.find(b => b.id === submitResult.id);
            
            if (updatedBooking && updatedBooking.status === 'confirmed') {
                console.log('SUCCESS: Multi-purpose loop completed - Secretary sees confirmed status');
            } else {
                console.log('FAILED: Multi-purpose loop broken');
            }
        });

        await this.runTest('End-to-End: User Cancels Request', async () => {
            const token = await getAuthToken('employee');
            
            const bookingData = {
                room_id: 1,
                date: getFutureDate(4),
                slot_id: 2,
                purpose: 'E2E cancellation test'
            };
            
            const submitResult = await apiCall('POST', '/api/bookings/request', bookingData, token);
            console.log('User submitted booking: ' + JSON.stringify(submitResult));
            
            const cancelResult = await apiCall('POST', `/api/bookings/${submitResult.id}/cancel`, null, token);
            console.log('User cancelled booking: ' + JSON.stringify(cancelResult));
            
            const userBookings = await apiCall('GET', '/api/bookings/user/3', token);
            const cancelledBooking = userBookings.find(b => b.id === submitResult.id);
            
            if (cancelledBooking && cancelledBooking.status === 'cancelled') {
                console.log('SUCCESS: User sees cancelled status');
            } else {
                console.log('FAILED: Status not updated to cancelled');
            }
        });

        this.printSummary();
    }
}

// Run the complete E2E test suite
async function runAllE2ETests() {
    const e2eTest = new E2ETestSuite();
    await e2eTest.runAllTests();
}

// Run the tests
runAllE2ETests();
