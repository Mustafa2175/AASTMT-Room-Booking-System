/**
 * Debug Test for Fixed Booking System
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testBookingFlow() {
    console.log('=== DEBUGGING BOOKING FLOW ===\n');
    
    try {
        // Step 1: Login as employee
        console.log('1. Logging in as Employee...');
        const empLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            employee_id: 'EMP001',
            password: 'password123'
        });
        const empToken = empLogin.data.token;
        console.log('   Employee login: SUCCESS');
        
        // Step 2: Submit booking
        console.log('\n2. Submitting booking request...');
        const bookingData = {
            room_id: 1,
            date: '2026-05-02',
            slot_id: 2,
            purpose: 'Debug test booking',
            booking_type: 'exceptional'
        };
        
        const booking = await axios.post(`${BASE_URL}/api/bookings/request`, bookingData, {
            headers: { 'Authorization': `Bearer ${empToken}` }
        });
        
        console.log('   Booking submitted: SUCCESS');
        console.log('   Booking ID:', booking.data.id);
        console.log('   Status:', booking.data.status);
        console.log('   User ID:', booking.data.user_id);
        
        // Step 3: Check user dashboard
        console.log('\n3. Checking user dashboard...');
        const userBookings = await axios.get(`${BASE_URL}/api/bookings/user/3`, {
            headers: { 'Authorization': `Bearer ${empToken}` }
        });
        
        console.log('   User bookings found:', userBookings.data.length);
        userBookings.data.forEach(b => {
            console.log(`   - ID: ${b.id}, Status: ${b.status}, Purpose: ${b.purpose}`);
        });
        
        // Step 4: Login as admin
        console.log('\n4. Logging in as Admin...');
        const adminLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            employee_id: 'ADMIN001',
            password: 'password123'
        });
        const adminToken = adminLogin.data.token;
        console.log('   Admin login: SUCCESS');
        
        // Step 5: Check admin pending
        console.log('\n5. Checking admin pending requests...');
        const pending = await axios.get(`${BASE_URL}/api/bookings/pending`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        
        console.log('   Pending requests found:', pending.data.length);
        pending.data.forEach(p => {
            console.log(`   - ID: ${p.id}, User: ${p.requester_name}, Status: ${p.status}`);
        });
        
        // Step 6: Approve a booking
        if (pending.data.length > 0) {
            const firstPending = pending.data[0];
            console.log('\n6. Approving booking...');
            console.log(`   Approving booking ID: ${firstPending.id}`);
            
            const approve = await axios.post(`${BASE_URL}/api/bookings/${firstPending.id}/approve`, {}, {
                headers: { 'Authorization': `Bearer ${adminToken}` }
            });
            
            console.log('   Approval: SUCCESS');
            console.log('   Message:', approve.data.message);
            console.log('   Status:', approve.data.status);
            
            // Step 7: Verify status change
            console.log('\n7. Verifying status change...');
            const updatedBookings = await axios.get(`${BASE_URL}/api/bookings/user/3`, {
                headers: { 'Authorization': `Bearer ${empToken}` }
            });
            
            const updatedBooking = updatedBookings.data.find(b => b.id === firstPending.id);
            if (updatedBooking) {
                console.log('   Status updated: SUCCESS');
                console.log('   New status:', updatedBooking.status);
                console.log('   Approved by:', updatedBooking.approved_by);
                console.log('   Approved at:', updatedBooking.approved_at);
            } else {
                console.log('   Status update: FAILED - Booking not found');
            }
            
            // Step 8: Check statistics
            console.log('\n8. Checking statistics...');
            const stats = {
                total: updatedBookings.data.length,
                pending: updatedBookings.data.filter(b => b.status === 'pending').length,
                confirmed: updatedBookings.data.filter(b => b.status === 'confirmed').length,
                rejected: updatedBookings.data.filter(b => b.status === 'rejected').length
            };
            
            console.log('   Statistics:');
            console.log(`   - Total: ${stats.total}`);
            console.log(`   - Pending: ${stats.pending}`);
            console.log(`   - Confirmed: ${stats.confirmed}`);
            console.log(`   - Rejected: ${stats.rejected}`);
            
            if (stats.confirmed > 0) {
                console.log('\n   SUCCESS: Statistics should now update correctly in UI!');
            }
        } else {
            console.log('\n6. No pending bookings to approve');
        }
        
    } catch (error) {
        console.error('ERROR:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
            console.error('Status:', error.response.status);
        }
    }
    
    console.log('\n=== DEBUG COMPLETE ===');
}

testBookingFlow();
