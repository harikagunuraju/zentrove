// Global variables
let currentUser = null;
let currentPOs = [];
let selectedPOId = null;

const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

function formatCurrency(value) {
    const amount = Number(value) || 0;
    return currencyFormatter.format(amount);
}

const statIcons = {
    sheets: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M8 9h8M8 13h8M8 17h5" stroke-width="1.6" stroke-linecap="round" />
    </svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <circle cx="12" cy="12" r="8" stroke-width="1.6" />
        <path d="M12 8v4l2.5 1.5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <circle cx="12" cy="12" r="8" stroke-width="1.6" />
        <path d="M9 12.2l2.2 2.2 4-4.4" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>`,
    cross: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <circle cx="12" cy="12" r="8" stroke-width="1.6" />
        <path d="M14.5 9.5l-5 5m0-5l5 5" stroke-width="1.6" stroke-linecap="round" />
    </svg>`,
    currency: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path d="M7 6h10M7 10h10M13 6c2 2 2 6-2 6H7l6 8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>`,
    box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M12 12 20 7.5" stroke-width="1.6" stroke-linejoin="round" />
        <path d="m12 12-8-4.5" stroke-width="1.6" stroke-linejoin="round" />
    </svg>`
};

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
    const welcomeHeading = document.getElementById('welcome-heading');
    if (welcomeHeading) {
        const fullName = currentUser.fullName || '';
        const firstName = fullName.split(' ')[0] || fullName;
        welcomeHeading.textContent = `Welcome back, ${firstName}`;
    }
    const welcomeRole = document.getElementById('welcome-role');
    if (welcomeRole) {
        welcomeRole.textContent = currentUser.role;
    }
    const welcomeDate = document.getElementById('welcome-date');
    if (welcomeDate) {
        welcomeDate.textContent = new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }
    
    // Show role-specific navigation
    if (currentUser.role === 'Logistics') {
        document.getElementById('create-po-link').style.display = 'flex';
        document.getElementById('create-po-btn').style.display = 'inline-block';
    }
    
    if (currentUser.role === 'Admin') {
        document.getElementById('admin-link').style.display = 'flex';
    }
    
    // Show role-specific table headers
    if (['Head of Department', 'Finance', 'Stores', 'Admin'].includes(currentUser.role)) {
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
                    <div class="stat-icon blue">${statIcons.sheets}</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Total POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">${statIcons.clock}</div>
                </div>
                <div class="stat-value">${stats.pending || 0}</div>
                <div class="stat-label">Pending Review</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">${statIcons.check}</div>
                </div>
                <div class="stat-value">${stats.approved || 0}</div>
                <div class="stat-label">Approved</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon red">${statIcons.cross}</div>
                </div>
                <div class="stat-value">${stats.rejected || 0}</div>
                <div class="stat-label">Rejected</div>
            </div>
        `;
    } else if (currentUser.role === 'Head of Department' || currentUser.role === 'Admin') {
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">${statIcons.sheets}</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Total POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">${statIcons.clock}</div>
                </div>
                <div class="stat-value">${stats.pending || 0}</div>
                <div class="stat-label">Awaiting Review</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">${statIcons.check}</div>
                </div>
                <div class="stat-value">${stats.approved || 0}</div>
                <div class="stat-label">Approved</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">${statIcons.currency}</div>
                </div>
                <div class="stat-value">${formatCurrency(stats.totalAmount)}</div>
                <div class="stat-label">Total Amount</div>
            </div>
        `;
    } else if (currentUser.role === 'Finance') {
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">${statIcons.sheets}</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Approved POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon red">${statIcons.cross}</div>
                </div>
                <div class="stat-value">${stats.notPaid || 0}</div>
                <div class="stat-label">Not Paid</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">${statIcons.clock}</div>
                </div>
                <div class="stat-value">${stats.partiallyPaid || 0}</div>
                <div class="stat-label">Partially Paid</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">${statIcons.check}</div>
                </div>
                <div class="stat-value">${stats.paid || 0}</div>
                <div class="stat-label">Paid</div>
            </div>
        `;
    } else if (currentUser.role === 'Stores') {
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon blue">${statIcons.sheets}</div>
                </div>
                <div class="stat-value">${stats.total || 0}</div>
                <div class="stat-label">Approved POs</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon red">${statIcons.cross}</div>
                </div>
                <div class="stat-value">${stats.notDelivered || 0}</div>
                <div class="stat-label">Not Delivered</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon yellow">${statIcons.clock}</div>
                </div>
                <div class="stat-value">${stats.partiallyDelivered || 0}</div>
                <div class="stat-label">Partially Delivered</div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon green">${statIcons.box}</div>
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
                        <div class="empty-state-icon">??</div>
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
        const paymentStatus = po.payment_status || 'Not Paid';
        const deliveryStatus = po.delivery_status || 'Not Delivered';
        const reviewStatus = po.status || 'Pending';
        const paymentClass = `badge-${paymentStatus.toLowerCase().replace(/\s+/g, '-')}`;
        const deliveryClass = `badge-${deliveryStatus.toLowerCase().replace(/\s+/g, '-')}`;
        const reviewClass = `badge-${reviewStatus.toLowerCase().replace(/\s+/g, '-')}`;
        const paymentStatusArg = JSON.stringify(paymentStatus);
        const deliveryStatusArg = JSON.stringify(deliveryStatus);

        const createActionButton = (label, classes, onClick, enabled = true, tooltip = '') => {
            const disabledAttr = enabled ? '' : ' disabled';
            const titleAttr = tooltip ? ` title="${tooltip.replace(/"/g, '&quot;')}"` : '';
            const onClickAttr = enabled && onClick
                ? ` onclick='${onClick.replace(/'/g, "\\'")}'`
                : '';
            return `<button class="${classes}"${onClickAttr}${disabledAttr}${titleAttr}>${label}</button>`;
        };

        const actionButtons = [];
        actionButtons.push(createActionButton('View', 'btn-icon btn-primary', `viewPODetails(${po.id})`));

        if (currentUser.role === 'Head of Department') {
            const canReview = reviewStatus === 'Pending';
            const hodTooltip = canReview ? '' : 'Actions available only while request is pending review';
            actionButtons.push(createActionButton('Approve', 'btn-icon btn-success', `openReviewModal(${po.id}, 'Approved')`, canReview, hodTooltip));
            actionButtons.push(createActionButton('Reject', 'btn-icon btn-danger', `openReviewModal(${po.id}, 'Rejected')`, canReview, hodTooltip));
            actionButtons.push(createActionButton('Hold', 'btn-icon btn-warning', `openReviewModal(${po.id}, 'On Hold')`, canReview, hodTooltip));
        }

        if (currentUser.role === 'Finance') {
            const hodApproved = reviewStatus === 'Approved';
            const financeTooltip = hodApproved ? '' : 'Awaiting head of department approval';
            actionButtons.push(createActionButton('Not Paid', 'btn-icon btn-danger', `openPaymentModal(${po.id}, ${paymentStatusArg}, 'Not Paid')`, hodApproved, financeTooltip));
            actionButtons.push(createActionButton('Partially Paid', 'btn-icon btn-warning', `openPaymentModal(${po.id}, ${paymentStatusArg}, 'Partially Paid')`, hodApproved, financeTooltip));
            actionButtons.push(createActionButton('Paid', 'btn-icon btn-success', `openPaymentModal(${po.id}, ${paymentStatusArg}, 'Paid')`, hodApproved, financeTooltip));
        }

        if (currentUser.role === 'Stores') {
            const financeCleared = ['Paid', 'Partially Paid'].includes(paymentStatus);
            const storesTooltip = financeCleared ? '' : 'Finance must mark as paid or partially paid before receiving goods';
            actionButtons.push(createActionButton('Not Delivered', 'btn-icon btn-danger', `openDeliveryModal(${po.id}, ${deliveryStatusArg}, 'Not Delivered')`, financeCleared, storesTooltip));
            actionButtons.push(createActionButton('Partially Delivered', 'btn-icon btn-warning', `openDeliveryModal(${po.id}, ${deliveryStatusArg}, 'Partially Delivered')`, financeCleared, storesTooltip));
            actionButtons.push(createActionButton('Received Delivery', 'btn-icon btn-success', `openDeliveryModal(${po.id}, ${deliveryStatusArg}, 'Delivered')`, financeCleared, storesTooltip));
        }

        const paymentCell = ['Head of Department', 'Finance', 'Stores', 'Admin'].includes(currentUser.role)
            ? `<td><span class="badge ${paymentClass}">${paymentStatus}</span></td>`
            : '';

        const deliveryCell = ['Head of Department', 'Finance', 'Stores', 'Admin'].includes(currentUser.role)
            ? `<td><span class="badge ${deliveryClass}">${deliveryStatus}</span></td>`
            : '';

        return `
            <tr>
                <td><strong>${po.po_number}</strong></td>
                <td>${po.vendor_name}</td>
                <td>${formatCurrency(po.total_amount)}</td>
                <td><span class="badge ${reviewClass}">${reviewStatus}</span></td>
                ${paymentCell}
                ${deliveryCell}
                <td>${createdDate}</td>
                <td>
                    <div class="action-buttons">
                        ${actionButtons.join(' ')}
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
                    <td>${formatCurrency(item.unit_price)}</td>
                    <td>${formatCurrency(item.total_price)}</td>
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
                            <td style="font-weight: bold;">${formatCurrency(po.total_amount)}</td>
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

// Open review modal (Head of Department)
function openReviewModal(poId, presetStatus = null) {
    selectedPOId = poId;
    const statusSelect = document.getElementById('review-status');
    const targetStatus = presetStatus || statusSelect.value || 'Approved';
    statusSelect.value = ['Approved', 'Rejected', 'On Hold'].includes(targetStatus) ? targetStatus : 'Approved';
    document.getElementById('review-notes').value = '';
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
function openPaymentModal(poId, currentStatus = 'Not Paid', presetStatus = null) {
    selectedPOId = poId;
    const statusSelect = document.getElementById('payment-status');
    const targetStatus = presetStatus || currentStatus || 'Not Paid';
    const allowedOptions = ['Not Paid', 'Partially Paid', 'Paid'];
    statusSelect.value = allowedOptions.includes(targetStatus) ? targetStatus : 'Not Paid';
    document.getElementById('payment-notes').value = '';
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

// Open delivery modal (Stores)
function openDeliveryModal(poId, currentStatus = 'Not Delivered', presetStatus = null) {
    selectedPOId = poId;
    const statusSelect = document.getElementById('delivery-status');
    const targetStatus = presetStatus || currentStatus || 'Not Delivered';
    const allowedOptions = ['Not Delivered', 'Partially Delivered', 'Delivered'];
    statusSelect.value = allowedOptions.includes(targetStatus) ? targetStatus : 'Not Delivered';
    document.getElementById('delivery-notes').value = '';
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
