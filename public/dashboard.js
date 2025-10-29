// Global variables
let currentUser = null;
let currentPOs = [];
let selectedPOId = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    await loadDashboard();
});

// Check authentication
async function checkAuth() {
    try {
        const response = await fetch('/api/auth/check');
        const data = await response.json();
        
        if (!data.authenticated) {
            window.location.href = '/';
            return;
        }
        
        currentUser = data.user;
        updateUserUI();
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = '/';
    }
}

// Update user interface with user info
function updateUserUI() {
    document.getElementById('user-name').textContent = currentUser.fullName;
    document.getElementById('user-role').textContent = currentUser.role;
    document.getElementById('user-avatar').textContent = currentUser.fullName.charAt(0).toUpperCase();
    document.getElementById('org-info').textContent = currentUser.orgId;
    
    // Show role-specific navigation
    if (currentUser.role === 'Logistics') {
        document.getElementById('create-po-link').style.display = 'flex';
        document.getElementById('create-po-btn').style.display = 'inline-block';
    }
    
    if (currentUser.role === 'Admin') {
        document.getElementById('admin-link').style.display = 'flex';
    }
    
    // Show role-specific table headers
    if (['Management', 'Finance', 'Head of Store', 'Admin'].includes(currentUser.role)) {
        document.getElementById('payment-status-header').style.display = 'table-cell';
        document.getElementById('delivery-status-header').style.display = 'table-cell';
    }
}

// Load dashboard data
async function loadDashboard() {
    await Promise.all([
        loadStats(),
        loadPurchaseOrders()
    ]);
}

// Load statistics
async function loadStats() {
    try {
        const response = await fetch('/api/dashboard/stats');
        const data = await response.json();
        
        if (data.success) {
            renderStats(data.stats);
        }
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

// Render statistics cards
function renderStats(stats) {
    const statsGrid = document.getElementById('stats-grid');
    statsGrid.innerHTML = '';
    
    // Role-specific stats
    if (currentUser.role === 'Logistics') {
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">📋</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Total POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">⏳</div>
                </div>
                <div class="stat-value">${stats.pending || 0}</div>
                <div class="stat-label">Pending Review</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">✓</div>
                </div>
                <div class="stat-value">${stats.approved || 0}</div>
                <div class="stat-label">Approved</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon red">✗</div>
                </div>
                <div class="stat-value">${stats.rejected || 0}</div>
                <div class="stat-label">Rejected</div>
            </div>
        `;
    } else if (currentUser.role === 'Management' || currentUser.role === 'Admin') {
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">📋</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Total POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">⏳</div>
                </div>
                <div class="stat-value">${stats.pending || 0}</div>
                <div class="stat-label">Awaiting Review</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">✓</div>
                </div>
                <div class="stat-value">${stats.approved || 0}</div>
                <div class="stat-label">Approved</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">💰</div>
                </div>
                <div class="stat-value">$${(stats.totalAmount || 0).toLocaleString()}</div>
                <div class="stat-label">Total Amount</div>
            </div>
        `;
    } else if (currentUser.role === 'Finance') {
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">📋</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Approved POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon red">⏳</div>
                </div>
                <div class="stat-value">${stats.notPaid || 0}</div>
                <div class="stat-label">Not Paid</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">⏳</div>
                </div>
                <div class="stat-value">${stats.paymentPending || 0}</div>
                <div class="stat-label">Payment Pending</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">✓</div>
                </div>
                <div class="stat-value">${stats.paid || 0}</div>
                <div class="stat-label">Paid</div>
            </div>
        `;
    } else if (currentUser.role === 'Head of Store') {
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">📋</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Approved POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon red">⏳</div>
                </div>
                <div class="stat-value">${stats.notDelivered || 0}</div>
                <div class="stat-label">Not Delivered</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">📦</div>
                </div>
                <div class="stat-value">${stats.partiallyDelivered || 0}</div>
                <div class="stat-label">Partially Delivered</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">✓</div>
                </div>
                <div class="stat-value">${stats.delivered || 0}</div>
                <div class="stat-label">Delivered</div>
            </div>
        `;
    }
}

// Load purchase orders
async function loadPurchaseOrders() {
    try {
        const response = await fetch('/api/purchase-orders');
        const data = await response.json();
        
        if (data.success) {
            currentPOs = data.purchaseOrders;
            renderPurchaseOrders(currentPOs);
        }
    } catch (error) {
        console.error('Failed to load purchase orders:', error);
        showAlert('Failed to load purchase orders', 'error');
    }
}

// Render purchase orders table
function renderPurchaseOrders(pos) {
    const tbody = document.getElementById('po-table-body');
    
    if (pos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <div class="empty-state-icon">📋</div>
                        <h3>No Purchase Orders</h3>
                        <p>There are no purchase orders to display</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = pos.map(po => {
        const createdDate = new Date(po.created_at).toLocaleDateString();
        let actions = `<button class="btn-icon btn-primary" onclick="viewPODetails(${po.id})">View</button>`;
        
        // Role-specific actions
        if (currentUser.role === 'Management' && po.status === 'Pending') {
            actions += ` <button class="btn-icon btn-success" onclick="openReviewModal(${po.id})">Review</button>`;
        }
        
        if (currentUser.role === 'Finance' && po.status === 'Approved') {
            actions += ` <button class="btn-icon btn-warning" onclick="openPaymentModal(${po.id}, '${po.payment_status}')">Payment</button>`;
        }
        
        if (currentUser.role === 'Head of Store' && po.status === 'Approved') {
            actions += ` <button class="btn-icon btn-info" onclick="openDeliveryModal(${po.id}, '${po.delivery_status}')">Delivery</button>`;
        }
        
        const paymentCell = ['Management', 'Finance', 'Head of Store', 'Admin'].includes(currentUser.role)
            ? `<td><span class="badge badge-${po.payment_status.toLowerCase().replace(' ', '-')}">${po.payment_status}</span></td>`
            : '';
        
        const deliveryCell = ['Management', 'Finance', 'Head of Store', 'Admin'].includes(currentUser.role)
            ? `<td><span class="badge badge-${po.delivery_status.toLowerCase().replace(' ', '-')}">${po.delivery_status}</span></td>`
            : '';
        
        return `
            <tr>
                <td><strong>${po.po_number}</strong></td>
                <td>${po.vendor_name}</td>
                <td>$${parseFloat(po.total_amount).toLocaleString()}</td>
                <td><span class="badge badge-${po.status.toLowerCase().replace(' ', '-')}">${po.status}</span></td>
                ${paymentCell}
                ${deliveryCell}
                <td>${createdDate}</td>
                <td>
                    <div class="action-buttons">
                        ${actions}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// View PO details
async function viewPODetails(poId) {
    try {
        const response = await fetch(`/api/purchase-orders/${poId}`);
        const data = await response.json();
        
        if (data.success) {
            const po = data.purchaseOrder;
            const items = data.items;
            
            const itemsHTML = items.map(item => `
                <tr>
                    <td>${item.item_name}</td>
                    <td>${item.quantity}</td>
                    <td>$${parseFloat(item.unit_price).toFixed(2)}</td>
                    <td>$${parseFloat(item.total_price).toFixed(2)}</td>
                </tr>
            `).join('');
            
            document.getElementById('po-details-content').innerHTML = `
                <div style="margin-bottom: 20px;">
                    <h3 style="margin-bottom: 10px;">PO #${po.po_number}</h3>
                    <p><strong>Vendor:</strong> ${po.vendor_name}</p>
                    <p><strong>Status:</strong> <span class="badge badge-${po.status.toLowerCase().replace(' ', '-')}">${po.status}</span></p>
                    <p><strong>Payment:</strong> <span class="badge badge-${po.payment_status.toLowerCase().replace(' ', '-')}">${po.payment_status}</span></p>
                    <p><strong>Delivery:</strong> <span class="badge badge-${po.delivery_status.toLowerCase().replace(' ', '-')}">${po.delivery_status}</span></p>
                    <p><strong>Created By:</strong> ${po.created_by} (${po.created_by_email})</p>
                    <p><strong>Created:</strong> ${new Date(po.created_at).toLocaleString()}</p>
                    ${po.description ? `<p><strong>Description:</strong> ${po.description}</p>` : ''}
                </div>
                
                <h4 style="margin-bottom: 15px;">Items</h4>
                <table style="width: 100%;">
                    <thead>
                        <tr>
                            <th>Item Name</th>
                            <th>Quantity</th>
                            <th>Unit Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHTML}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="3" style="text-align: right; font-weight: bold;">Total Amount:</td>
                            <td style="font-weight: bold;">$${parseFloat(po.total_amount).toFixed(2)}</td>
                        </tr>
                    </tfoot>
                </table>
            `;
            
            openModal('po-details-modal');
        }
    } catch (error) {
        console.error('Failed to load PO details:', error);
        showAlert('Failed to load PO details', 'error');
    }
}

// Open review modal (Management)
function openReviewModal(poId) {
    selectedPOId = poId;
    openModal('review-modal');
}

// Submit review
async function submitReview() {
    const status = document.getElementById('review-status').value;
    const notes = document.getElementById('review-notes').value;
    
    try {
        const response = await fetch(`/api/purchase-orders/${selectedPOId}/review`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status, notes })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            closeModal('review-modal');
            await loadDashboard();
        } else {
            showAlert(data.message || 'Failed to submit review', 'error');
        }
    } catch (error) {
        console.error('Review submission failed:', error);
        showAlert('Failed to submit review', 'error');
    }
}

// Open payment modal (Finance)
function openPaymentModal(poId, currentStatus) {
    selectedPOId = poId;
    document.getElementById('payment-status').value = currentStatus;
    openModal('payment-modal');
}

// Submit payment update
async function submitPaymentUpdate() {
    const paymentStatus = document.getElementById('payment-status').value;
    const notes = document.getElementById('payment-notes').value;
    
    try {
        const response = await fetch(`/api/purchase-orders/${selectedPOId}/payment`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ paymentStatus, notes })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            closeModal('payment-modal');
            await loadDashboard();
        } else {
            showAlert(data.message || 'Failed to update payment status', 'error');
        }
    } catch (error) {
        console.error('Payment update failed:', error);
        showAlert('Failed to update payment status', 'error');
    }
}

// Open delivery modal (Head of Store)
function openDeliveryModal(poId, currentStatus) {
    selectedPOId = poId;
    document.getElementById('delivery-status').value = currentStatus;
    openModal('delivery-modal');
}

// Submit delivery update
async function submitDeliveryUpdate() {
    const deliveryStatus = document.getElementById('delivery-status').value;
    const notes = document.getElementById('delivery-notes').value;
    
    try {
        const response = await fetch(`/api/purchase-orders/${selectedPOId}/delivery`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ deliveryStatus, notes })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            closeModal('delivery-modal');
            await loadDashboard();
        } else {
            showAlert(data.message || 'Failed to update delivery status', 'error');
        }
    } catch (error) {
        console.error('Delivery update failed:', error);
        showAlert('Failed to update delivery status', 'error');
    }
}

// Modal utilities
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Alert utility
function showAlert(message, type = 'error') {
    const alertContainer = document.getElementById('alert-container');
    alertContainer.innerHTML = `
        <div class="alert alert-${type}">
            ${message}
        </div>
    `;
    
    setTimeout(() => {
        alertContainer.innerHTML = '';
    }, 5000);
}

// Logout
async function logout() {
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
    } catch (error) {
        console.error('Logout failed:', error);
    }
}
