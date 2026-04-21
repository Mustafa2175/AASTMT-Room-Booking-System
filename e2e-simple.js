/**
 * AASTMT Room Booking System - Simple E2E Tests
 * Tests core functionality of all 5 phases
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

const TEST_USERS = {
    admin: { employee_id: 'ADMIN001', password: 'password123', role: 'admin' },
    branch_manager: { employee_id: 'BM001', password: 'password123', role: 'branch_manager' },
    employee: { employee_id: 'EMP001', password: 'password123', role: 'employee' },
    secretary: { employee_id: 'SEC001', password: 'password123', role: 'secretary' }
};

// Helper functions
async function getAuthToken(userType) {
    const user = TEST_USERS[userType];
    const response = await axios.post(`${BASE_URL}/api/auth/login`, {
        employee_id: user.employee_id,
        password: user.password
    });
    return response.data.token;
}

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

function getFutureDate(days = 2) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
}

// Test runner
class SimpleE2ETestSuite {
    constructor() {
        this.passed = 0;
        this.failed = 0;
        this.total = 0;
    }

    async runTest(name, testFn) {
        this.total++;
        console.log(`\n=== ${name} ===`);
        
        try {
            await testFn();
            this.passed++;
            console.log(`PASSED: ${name}`);
        } catch (error) {
            this.failed++;
            console.log(`FAILED: ${name}`);
            console.log(`Error: ${error.message}`);
        }
    }

    printSummary() {
        console.log('\n========================================');
        console.log('E2E TEST RESULTS SUMMARY');
        console.log('========================================');
        console.log(`Total: ${this.total}, Passed: ${this.passed}, Failed: ${this.failed}`);
        
        if (this.failed === 0) {
            console.log('ALL TESTS PASSED! ' + '¡'.repeat(20));
        } else {
            console.log(`${this.failed} tests failed.`);
        }
        console.log('========================================');
    }

    async runAllTests() {
        console.log('Starting AASTMT Room Booking System E2E Tests...\n');

        // Phase 1: Authentication Tests
        await this.runTest('Admin Login', async () => {
            const token = await getAuthToken('admin');
            if (!token) throw new Error('Admin login failed');
            console.log('Admin login successful');
        });

        await this.runTest('Branch Manager Login', async () => {
            const token = await getAuthToken('branch_manager');
            if (!token) throw new Error('BM login failed');
            console.log('Branch Manager login successful');
        });

        await this.runTest('Employee Login', async () => {
            const token = await getAuthToken('employee');
            if (!token) throw new Error('Employee login failed');
            console.log('Employee login successful');
        });

        await this.runTest('Secretary Login', async () => {
            const token = await getAuthToken('secretary');
            if (!token) throw new Error('Secretary login failed');
            console.log('Secretary login successful');
        });

        // Phase 2: Configuration Tests
        await this.runTest('Admin Room CRUD', async () => {
            const token = await getAuthToken('admin');
            
            // Create room
            const room = await apiCall('POST', '/api/rooms', {
                name: 'E2E Test Room',
                type: 'lecture'
            }, token);
            console.log('Room created:', room.name);
            
            // Update room
            const updated = await apiCall('PUT', `/api/rooms/${room.id}`, {
                name: 'E2E Test Room Updated',
                type: 'multipurpose'
            }, token);
            console.log('Room updated:', updated.name);
            
            // Delete room
            await apiCall('DELETE', `/api/rooms/${room.id}`, null, token);
            console.log('Room deleted successfully');
        });

        await this.runTest('Admin Time Slot CRUD', async () => {
            const token = await getAuthToken('admin');
            
            // Create time slot
            const slot = await apiCall('POST', '/api/time-slots', {
                label: 'E2E Test Slot',
                start_time: '08:00:00',
                end_time: '09:30:00'
            }, token);
            console.log('Time slot created:', slot.label);
            
            // Update time slot
            const updated = await apiCall('PUT', `/api/time-slots/${slot.id}`, {
                label: 'E2E Test Slot Updated',
                start_time: '08:30:00',
                end_time: '10:00:00'
            }, token);
            console.log('Time slot updated:', updated.label);
            
            // Delete time slot
            await apiCall('DELETE', `/api/time-slots/${slot.id}`, null, token);
            console.log('Time slot deleted successfully');
        });

        // Phase 3: Booking Request Tests
        await this.runTest('Employee Booking Request', async () => {
            const token = await getAuthToken('employee');
            
            // Submit booking request
            const booking = await apiCall('POST', '/api/bookings/request', {
                room_id: 1,
                date: getFutureDate(2),
                slot_id: 2,
                purpose: 'E2E test booking',
                booking_type: 'exceptional'
            }, token);
            console.log('Booking submitted:', booking.id, booking.status);
            
            if (booking.status !== 'pending') {
                throw new Error('Booking should be pending');
            }
        });

        await this.runTest('Secretary MP Room Request', async () => {
            const token = await getAuthToken('secretary');
            
            // Submit multi-purpose booking request
            const booking = await apiCall('POST', '/api/bookings/request', {
                room_id: 2,
                date: getFutureDate(3),
                slot_id: 3,
                purpose: 'E2E Secretary test',
                booking_type: 'multipurpose'
            }, token);
            console.log('Secretary booking submitted:', booking.id, booking.status);
        });

        await this.runTest('Room Type Filtering', async () => {
            const secToken = await getAuthToken('secretary');
            const empToken = await getAuthToken('employee');
            
            // Secretary should see all rooms (API allows, frontend filters)
            const secRooms = await apiCall('GET', '/api/rooms', null, secToken);
            const empRooms = await apiCall('GET', '/api/rooms', null, empToken);
            
            console.log('Secretary sees rooms:', secRooms.length);
            console.log('Employee sees rooms:', empRooms.length);
            
            if (secRooms.length !== empRooms.length) {
                throw new Error('Room count mismatch');
            }
        });

        // Phase 4: Approval Workflow Tests
        await this.runTest('Admin Lecture Room Approval', async () => {
            const token = await getAuthToken('admin');
            
            // Get pending requests
            const pending = await apiCall('GET', '/api/bookings/pending', token);
            const lectureBookings = pending.filter(b => b.booking_type === 'exceptional');
            
            if (lectureBookings.length > 0) {
                const booking = lectureBookings[0];
                
                // Approve lecture room booking
                const result = await apiCall('POST', `/api/bookings/${booking.id}/approve`, null, token);
                console.log('Lecture room approved:', result.message);
                
                if (result.status !== 'confirmed') {
                    throw new Error('Status should be confirmed');
                }
            } else {
                console.log('No lecture room bookings to approve');
            }
        });

        await this.runTest('Multi-Purpose Room Forwarding', async () => {
            const token = await getAuthToken('admin');
            
            const pending = await apiCall('GET', '/api/bookings/pending', token);
            const mpBookings = pending.filter(b => b.booking_type === 'multipurpose');
            
            if (mpBookings.length > 0) {
                const booking = mpBookings[0];
                
                // Forward to Branch Manager
                const result = await apiCall('POST', `/api/bookings/${booking.id}/forward`, null, token);
                console.log('Multi-purpose forwarded:', result.message);
            } else {
                console.log('No multi-purpose bookings to forward');
            }
        });

        await this.runTest('Branch Manager Approval', async () => {
            const token = await getAuthToken('branch_manager');
            
            // Get multi-purpose pending bookings
            const pending = await apiCall('GET', '/api/bookings/multipurpose-pending', token);
            
            if (pending.length > 0) {
                const booking = pending[0];
                
                // Branch Manager approves
                const result = await apiCall('POST', `/api/bookings/${booking.id}/approve`, null, token);
                console.log('BM approved multi-purpose:', result.message);
                
                if (result.status !== 'confirmed') {
                    throw new Error('Status should be confirmed');
                }
            } else {
                console.log('No multi-purpose bookings for BM approval');
            }
        });

        // Phase 5: Dashboard Tests
        await this.runTest('User Dashboard Data', async () => {
            const empToken = await getAuthToken('employee');
            const secToken = await getAuthToken('secretary');
            
            // Get user bookings
            const empBookings = await apiCall('GET', '/api/bookings/user/3', empToken);
            const secBookings = await apiCall('GET', '/api/bookings/user/4', secToken);
            
            console.log('Employee bookings:', empBookings.length);
            console.log('Secretary bookings:', secBookings.length);
            
            // Verify data belongs to user
            const empOwnBookings = empBookings.filter(b => b.user_id === 3);
            if (empOwnBookings.length !== empBookings.length) {
                throw new Error('Employee sees other users bookings');
            }
            
            // Check status distribution
            const stats = {
                pending: empBookings.filter(b => b.status === 'pending').length,
                confirmed: empBookings.filter(b => b.status === 'confirmed').length,
                rejected: empBookings.filter(b => b.status === 'rejected').length
            };
            console.log('Employee status distribution:', JSON.stringify(stats));
        });

        await this.runTest('Rejection Details', async () => {
            const token = await getAuthToken('admin');
            
            // Get pending bookings
            const pending = await apiCall('GET', '/api/bookings/pending', token);
            
            if (pending.length > 0) {
                const booking = pending[0];
                
                // Reject with reason
                const result = await apiCall('POST', `/api/bookings/${booking.id}/reject`, {
                    reason: 'Room maintenance scheduled',
                    alternative_suggestion: 'Try Room C301'
                }, token);
                
                console.log('Booking rejected:', result.message);
                console.log('Rejection reason:', result.rejection_reason);
                console.log('Alternative:', result.alternative_suggestion);
                
                if (!result.rejection_reason) {
                    throw new Error('Rejection reason missing');
                }
            } else {
                console.log('No bookings to reject');
            }
        });

        // End-to-End Workflow Tests
        await this.runTest('Complete Booking Loop', async () => {
            // Step 1: Employee submits booking
            const empToken = await getAuthToken('employee');
            const booking = await apiCall('POST', '/api/bookings/request', {
                room_id: 1,
                date: getFutureDate(5),
                slot_id: 2,
                purpose: 'E2E complete loop test',
                booking_type: 'exceptional'
            }, empToken);
            
            console.log('Step 1 - Employee submitted:', booking.id);
            
            // Step 2: Admin approves
            const adminToken = await getAuthToken('admin');
            const approve = await apiCall('POST', `/api/bookings/${booking.id}/approve`, null, adminToken);
            
            console.log('Step 2 - Admin approved:', approve.message);
            
            // Step 3: User sees updated status
            const updatedBookings = await apiCall('GET', '/api/bookings/user/3', empToken);
            const updatedBooking = updatedBookings.find(b => b.id === booking.id);
            
            if (updatedBooking && updatedBooking.status === 'confirmed') {
                console.log('Step 3 - User sees confirmed status: SUCCESS');
            } else {
                throw new Error('Complete loop failed - status not updated');
            }
        });

        await this.runTest('Multi-Purpose Two-Path Loop', async () => {
            // Step 1: Secretary submits MP booking
            const secToken = await getAuthToken('secretary');
            const booking = await apiCall('POST', '/api/bookings/request', {
                room_id: 2,
                date: getFutureDate(6),
                slot_id: 3,
                purpose: 'E2E two-path test',
                booking_type: 'multipurpose'
            }, secToken);
            
            console.log('Step 1 - Secretary submitted:', booking.id);
            
            // Step 2: Admin forwards to BM
            const adminToken = await getAuthToken('admin');
            const forward = await apiCall('POST', `/api/bookings/${booking.id}/forward`, null, adminToken);
            
            console.log('Step 2 - Admin forwarded:', forward.message);
            
            // Step 3: Branch Manager approves
            const bmToken = await getAuthToken('branch_manager');
            const approve = await apiCall('POST', `/api/bookings/${booking.id}/approve`, null, bmToken);
            
            console.log('Step 3 - BM approved:', approve.message);
            
            // Step 4: Secretary sees updated status
            const updatedBookings = await apiCall('GET', '/api/bookings/user/4', secToken);
            const updatedBooking = updatedBookings.find(b => b.id === booking.id);
            
            if (updatedBooking && updatedBooking.status === 'confirmed') {
                console.log('Step 4 - Secretary sees confirmed status: SUCCESS');
            } else {
                throw new Error('Two-path loop failed');
            }
        });

        this.printSummary();
    }
}

// Run tests
async function runE2ETests() {
    const testSuite = new SimpleE2ETestSuite();
    await testSuite.runAllTests();
}

runE2ETests();
