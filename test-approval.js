/**
 * Test Approval Flow
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testApprovalFlow() {
    console.log('=== TESTING APPROVAL FLOW ===\n');
    
    try {
        // Step 1: Login as admin
        console.log('1. Admin login...');
        const adminLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            employee_id: 'ADMIN001',
            password: 'password123'
        });
        const adminToken = adminLogin.data.token;
        console.log('   Admin login: SUCCESS');
        
        // Step 2: Check pending bookings
        console.log('\n2. Get pending bookings...');
        const pending = await axios.get(`${BASE_URL}/api/bookings/pending`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        
        console.log('   Pending bookings found:', pending.data.length);
        pending.data.forEach(p => {
            console.log(`   - ID: ${p.id}, Status: ${p.status}, Type: ${p.booking_type}`);
        });
        
        if (pending.data.length > 0) {
            const firstBooking = pending.data[0];
            console.log(`\n3. Approving booking ID: ${firstBooking.id}...`);
            
            // Step 3: Approve the booking
            const approve = await axios.post(`${BASE_URL}/api/bookings/${firstBooking.id}/approve`, {}, {
                headers: { 'Authorization': `Bearer ${adminToken}` }
            });
            
            console.log('   Approval API response:', approve.data);
            
            // Step 4: Check pending bookings again
            console.log('\n4. Check pending bookings after approval...');
            const pendingAfter = await axios.get(`${BASE_URL}/api/bookings/pending`, {
                headers: { 'Authorization': `Bearer ${adminToken}` }
            });
            
            console.log('   Pending bookings after approval:', pendingAfter.data.length);
            pendingAfter.data.forEach(p => {
                console.log(`   - ID: ${p.id}, Status: ${p.status}`);
            });
            
            // Step 5: Check if booking moved to confirmed
            console.log('\n5. Check confirmed bookings...');
            const confirmed = await axios.get(`${BASE_URL}/api/bookings/confirmed`, {
                headers: { 'Authorization': `Bearer ${adminToken}` }
            });
            
            console.log('   Confirmed bookings found:', confirmed.data.length);
            confirmed.data.forEach(c => {
                console.log(`   - ID: ${c.id}, Status: ${c.status}, Approved by: ${c.approved_by}`);
            });
            
            // Verify the booking moved correctly
            const approvedBooking = confirmed.data.find(c => c.id === firstBooking.id);
            const stillPending = pendingAfter.data.find(p => p.id === firstBooking.id);
            
            if (approvedBooking && !stillPending) {
                console.log('\n✅ SUCCESS: Booking moved from pending to confirmed!');
            } else {
                console.log('\n❌ ISSUE: Booking still in pending or not in confirmed');
                if (stillPending) console.log('   - Still in pending list');
                if (!approvedBooking) console.log('   - Not found in confirmed list');
            }
        } else {
            console.log('\nNo pending bookings to approve');
        }
        
    } catch (error) {
        console.error('ERROR:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
            console.error('Status:', error.response.status);
        }
    }
    
    console.log('\n=== TEST COMPLETE ===');
}

testApprovalFlow();
