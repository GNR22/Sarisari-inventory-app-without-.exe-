// Sari-Sari Store Inventory Management System
class InventoryManager {
    constructor() {
        this.items = [];
        this.sales = [];
        this.currentView = 'grid';
        this.currentSort = 'name';
        this.currentFilter = '';
        this.searchTerm = '';
        this.editingItemId = null;
        this.deletingItemId = null;
        this.sellingItemId = null;
        
        this.init();
    }

    init() {
        // Clear existing data to start fresh (only on first load)
        if (!sessionStorage.getItem('inventoryCleared')) {
            localStorage.removeItem('sariSariInventory');
            localStorage.removeItem('sariSariSales');
            sessionStorage.setItem('inventoryCleared', 'true');
        }
        
        this.loadFromStorage();
        this.bindEvents();
        this.renderInventory();
        this.renderSales();
        this.updateStatistics();
    }

    // Event Binding
    bindEvents() {
        // Form submissions
        document.getElementById('addItemForm').addEventListener('submit', (e) => this.handleAddItem(e));
        document.getElementById('editItemForm').addEventListener('submit', (e) => this.handleEditItem(e));
        document.getElementById('salesForm').addEventListener('submit', (e) => this.handleSale(e));
        
        // Enhanced real-time search and filter
        document.getElementById('searchInput').addEventListener('input', (e) => this.handleRealTimeSearch(e));
        document.getElementById('searchBtn').addEventListener('click', () => this.performSearch());
        document.getElementById('categoryFilter').addEventListener('change', (e) => this.handleFilter(e));
        document.getElementById('sortBy').addEventListener('change', (e) => this.handleSort(e));
        
        // View controls
        document.getElementById('gridViewBtn').addEventListener('click', () => this.setView('grid'));
        document.getElementById('listViewBtn').addEventListener('click', () => this.setView('list'));
        
        // Modal controls
        document.getElementById('closeModal').addEventListener('click', () => this.closeEditModal());
        document.getElementById('cancelEdit').addEventListener('click', () => this.closeEditModal());
        document.getElementById('closeDeleteModal').addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('cancelDelete').addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('confirmDelete').addEventListener('click', () => this.confirmDelete());
        // Sales modal controls
        document.getElementById('closeSalesModal').addEventListener('click', () => this.closeSalesModal());
        document.getElementById('cancelSale').addEventListener('click', () => this.closeSalesModal());
        document.getElementById('saleQuantity').addEventListener('input', (e) => this.updateSaleSummary());
        
        // Sales controls
        document.getElementById('exportSalesBtn').addEventListener('click', () => this.exportSales());
        document.getElementById('clearSalesBtn').addEventListener('click', () => this.clearSales());
        
        // Data import/export controls
        document.getElementById('importDataBtn').addEventListener('click', () => this.triggerImport());
        document.getElementById('exportDataBtn').addEventListener('click', () => this.exportToJSON());
        document.getElementById('importFileInput').addEventListener('change', (e) => this.handleFileImport(e));
        
        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeEditModal();
                this.closeDeleteModal();
                this.closeSalesModal();
            }
            
            // Close quick search results when clicking outside
            if (!e.target.closest('.search-section')) {
                document.getElementById('quickSearchResults').classList.remove('show');
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    // Data Management
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    addItem(itemData) {
        const item = {
            id: this.generateId(),
            name: itemData.itemName.trim(),
            category: itemData.category,
            quantity: parseInt(itemData.quantity),
            price: parseFloat(itemData.price),
            supplier: itemData.supplier ? itemData.supplier.trim() : '',
            description: itemData.description ? itemData.description.trim() : '',
            dateAdded: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
        };

        this.items.push(item);
        this.saveToStorage();
        this.renderInventory();
        this.updateStatistics();
        
        this.showToast(`${item.name} added successfully!`, 'success');
        return item;
    }

    updateItem(id, itemData) {
        const index = this.items.findIndex(item => item.id === id);
        if (index !== -1) {
            this.items[index] = {
                ...this.items[index],
                name: itemData.itemName.trim(),
                category: itemData.category,
                quantity: parseInt(itemData.quantity),
                price: parseFloat(itemData.price),
                supplier: itemData.supplier ? itemData.supplier.trim() : '',
                description: itemData.description ? itemData.description.trim() : '',
                lastUpdated: new Date().toISOString()
            };
            
            this.saveToStorage();
            this.renderInventory();
            this.updateStatistics();
            
            this.showToast(`${this.items[index].name} updated successfully!`, 'success');
            return this.items[index];
        }
        return null;
    }

    deleteItem(id) {
        const index = this.items.findIndex(item => item.id === id);
        if (index !== -1) {
            const deletedItem = this.items.splice(index, 1)[0];
            this.saveToStorage();
            this.renderInventory();
            this.updateStatistics();
            
            this.showToast(`${deletedItem.name} deleted successfully!`, 'success');
            return deletedItem;
        }
        return null;
    }

    getFilteredAndSortedItems() {
        let filteredItems = [...this.items];

        // Apply search filter
        if (this.searchTerm) {
            filteredItems = filteredItems.filter(item =>
                item.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                item.category.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                item.supplier.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                item.description.toLowerCase().includes(this.searchTerm.toLowerCase())
            );
        }

        // Apply category filter
        if (this.currentFilter) {
            filteredItems = filteredItems.filter(item => item.category === this.currentFilter);
        }

        // Apply sorting (always ascending/left-to-right)
        filteredItems.sort((a, b) => {
            switch (this.currentSort) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'category':
                    return a.category.localeCompare(b.category);
                case 'quantity':
                    return a.quantity - b.quantity; // Low to high
                case 'price':
                    return a.price - b.price; // Low to high
                case 'date':
                    return new Date(a.dateAdded) - new Date(b.dateAdded); // Old to new
                default:
                    return 0;
            }
        });

        return filteredItems;
    }

    // Event Handlers
    handleAddItem(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const itemData = Object.fromEntries(formData);
        
        // Validation
        if (!this.validateItemData(itemData)) {
            return;
        }
        
        this.addItem(itemData);
        e.target.reset();
    }

    handleEditItem(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const itemData = Object.fromEntries(formData);
        
        // Validation
        if (!this.validateItemData(itemData)) {
            return;
        }
        
        this.updateItem(this.editingItemId, itemData);
        this.closeEditModal();
    }

    handleRealTimeSearch(e) {
        this.searchTerm = e.target.value;
        this.showSearchIndicator(true);
        this.debounceSearch();
    }

    handleSearch(e) {
        this.searchTerm = e.target.value;
        this.debounceSearch();
    }

    handleFilter(e) {
        this.currentFilter = e.target.value;
        this.renderInventory();
    }

    handleSort(e) {
        this.currentSort = e.target.value;
        this.renderInventory();
    }

    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + K for search focus
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('searchInput').focus();
        }
        
        // Escape to close modals and quick search
        if (e.key === 'Escape') {
            this.closeEditModal();
            this.closeDeleteModal();
            this.closeSalesModal();
            document.getElementById('quickSearchResults').classList.remove('show');
        }
        
        // Enter to scroll to inventory when search results are clickable
        if (e.key === 'Enter' && document.getElementById('searchResults').classList.contains('clickable')) {
            this.scrollToInventory();
        }
        
        // Arrow keys to navigate quick search results
        if (document.getElementById('quickSearchResults').classList.contains('show')) {
            const items = document.querySelectorAll('.quick-search-item');
            let currentIndex = Array.from(items).findIndex(item => item.classList.contains('keyboard-selected'));
            
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (currentIndex < items.length - 1) {
                    if (currentIndex >= 0) items[currentIndex].classList.remove('keyboard-selected');
                    items[currentIndex + 1].classList.add('keyboard-selected');
                } else if (items.length > 0) {
                    if (currentIndex >= 0) items[currentIndex].classList.remove('keyboard-selected');
                    items[0].classList.add('keyboard-selected');
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (currentIndex > 0) {
                    items[currentIndex].classList.remove('keyboard-selected');
                    items[currentIndex - 1].classList.add('keyboard-selected');
                } else if (items.length > 0) {
                    if (currentIndex >= 0) items[currentIndex].classList.remove('keyboard-selected');
                    items[items.length - 1].classList.add('keyboard-selected');
                }
            } else if (e.key === 'Enter' && currentIndex >= 0) {
                e.preventDefault();
                const itemId = items[currentIndex].dataset.itemId;
                this.scrollToInventoryItem(itemId);
            }
        }
    }

    // Validation
    validateItemData(data) {
        const errors = [];
        
        if (!data.itemName || data.itemName.trim().length < 2) {
            errors.push('Item name must be at least 2 characters long');
        }
        
        if (!data.category) {
            errors.push('Please select a category');
        }
        
        if (!data.quantity || parseInt(data.quantity) < 0) {
            errors.push('Quantity must be a positive number');
        }
        
        if (!data.price || parseFloat(data.price) < 0) {
            errors.push('Price must be a positive number');
        }
        
        if (errors.length > 0) {
            this.showToast(errors.join(', '), 'error');
            return false;
        }
        
        return true;
    }

    // Enhanced search with debouncing and visual feedback
    debounceSearch() {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.renderInventory();
            this.updateSearchResults();
            this.showSearchIndicator(false);
        }, 200); // Faster response for better UX
    }

    showSearchIndicator(show) {
        const searchGroup = document.querySelector('.search-group');
        if (show) {
            searchGroup.classList.add('searching');
        } else {
            searchGroup.classList.remove('searching');
        }
    }

    updateSearchResults() {
        const filteredItems = this.getFilteredAndSortedItems();
        const resultsDiv = document.getElementById('searchResults');
        const quickResultsDiv = document.getElementById('quickSearchResults');
        
        if (this.searchTerm || this.currentFilter) {
            resultsDiv.classList.add('show');
            
            if (filteredItems.length === 0) {
                resultsDiv.innerHTML = '<span class="highlight">No</span> items found matching your search';
                resultsDiv.classList.remove('clickable');
                quickResultsDiv.classList.remove('show');
            } else {
                // Make results clickable
                resultsDiv.classList.add('clickable');
                resultsDiv.innerHTML = `<i class="fas fa-search"></i> <span class="highlight">${filteredItems.length}</span> item${filteredItems.length === 1 ? '' : 's'} found - Click to view`;
                
                // Show quick search results for better UX
                this.renderQuickSearchResults(filteredItems.slice(0, 5)); // Show top 5 results
                
                // Add click handler to scroll to inventory
                resultsDiv.onclick = () => this.scrollToInventory();
            }
        } else {
            resultsDiv.classList.remove('show', 'clickable');
            quickResultsDiv.classList.remove('show');
            resultsDiv.onclick = null;
        }
    }

    renderQuickSearchResults(items) {
        const quickResultsDiv = document.getElementById('quickSearchResults');
        
        if (items.length === 0) {
            quickResultsDiv.classList.remove('show');
            return;
        }
        
        const header = `
            <div class="quick-search-header">
                <i class="fas fa-bolt"></i>
                Quick Access (Top ${items.length} results)
            </div>
        `;
        
        const itemsHtml = items.map(item => {
            const isLowStock = item.quantity <= 1;
            const categoryIcon = this.getCategoryIcon(item.category);
            
            return `
                <div class="quick-search-item" data-item-id="${item.id}">
                    <div class="quick-search-item-icon">
                        <i class="fas fa-${categoryIcon}"></i>
                    </div>
                    <div class="quick-search-item-content">
                        <div class="quick-search-item-name">${this.escapeHtml(item.name)}</div>
                        <div class="quick-search-item-details">
                            <span class="quick-search-item-category">${item.category}</span>
                            <span class="quick-search-item-price">₱${item.price.toFixed(2)}</span>
                            <span class="quick-search-item-quantity ${isLowStock ? 'low-stock' : ''}">
                                Qty: ${item.quantity}${isLowStock ? ' (Low Stock!)' : ''}
                            </span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        const footer = `
            <div class="quick-search-footer">
                <div>Click any item to go to inventory section</div>
                <button class="btn btn-primary" onclick="inventoryManager.scrollToInventory()">
                    <i class="fas fa-list"></i> View All Results
                </button>
            </div>
        `;
        
        quickResultsDiv.innerHTML = header + itemsHtml + footer;
        quickResultsDiv.classList.add('show');
        
        // Add click handlers to quick search items
        quickResultsDiv.querySelectorAll('.quick-search-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const itemId = e.currentTarget.dataset.itemId;
                this.scrollToInventoryItem(itemId);
            });
        });
    }

    getCategoryIcon(category) {
        const icons = {
            'Food & Beverages': 'utensils',
            'Personal Care': 'user-check',
            'Household Items': 'home',
            'School/Office Supplies': 'pencil-alt',
            'Snacks & Candies': 'candy-cane',
            'Medicines': 'pills',
            'Others': 'box'
        };
        return icons[category] || 'box';
    }

    scrollToInventory() {
        const inventorySection = document.querySelector('.inventory-section');
        if (inventorySection) {
            inventorySection.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start' 
            });
            
            // Add a highlight effect
            inventorySection.style.boxShadow = '0 0 20px rgba(102, 126, 234, 0.3)';
            setTimeout(() => {
                inventorySection.style.boxShadow = '';
            }, 2000);
        }
    }

    scrollToInventoryItem(itemId) {
        // First scroll to inventory section
        this.scrollToInventory();
        
        // Then highlight the specific item
        setTimeout(() => {
            const itemCard = document.querySelector(`[data-id="${itemId}"]`);
            if (itemCard) {
                itemCard.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'center' 
                });
                
                // Highlight the specific item
                itemCard.style.transform = 'scale(1.05)';
                itemCard.style.boxShadow = '0 15px 40px rgba(102, 126, 234, 0.4)';
                itemCard.style.border = '3px solid #667eea';
                
                setTimeout(() => {
                    itemCard.style.transform = '';
                    itemCard.style.boxShadow = '';
                    itemCard.style.border = '';
                }, 3000);
            }
        }, 500);
    }

    performSearch() {
        this.renderInventory();
    }

    // View Management
    setView(view) {
        this.currentView = view;
        
        // Update button states
        document.getElementById('gridViewBtn').classList.toggle('active', view === 'grid');
        document.getElementById('listViewBtn').classList.toggle('active', view === 'list');
        
        this.renderInventory();
    }

    // Rendering
    renderInventory() {
        const container = document.getElementById('inventoryContainer');
        const emptyState = document.getElementById('emptyState');
        const items = this.getFilteredAndSortedItems();

        if (items.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        
        // Update container class based on view
        container.className = this.currentView === 'grid' ? 'inventory-grid' : 'inventory-list';
        
        container.innerHTML = items.map(item => 
            this.currentView === 'grid' ? this.renderItemCard(item) : this.renderItemListCard(item)
        ).join('');
        
        // Bind item-specific events
        this.bindItemEvents();
    }

    renderItemCard(item) {
        const isLowStock = item.quantity <= 1;
        const stockClass = isLowStock ? 'low-stock' : '';
        
        return `
            <div class="item-card ${stockClass}" data-id="${item.id}">
                <div class="item-header">
                    <div>
                        <div class="item-name">${this.escapeHtml(item.name)}</div>
                        <div class="item-category">${item.category}</div>
                    </div>
                    ${isLowStock ? '<i class="fas fa-exclamation-triangle text-warning" title="Low Stock"></i>' : ''}
                </div>
                
                <div class="item-details">
                    <div class="item-detail">
                        <label>Quantity</label>
                        <span class="${isLowStock ? 'text-danger' : ''}">${item.quantity}</span>
                    </div>
                    <div class="item-detail">
                        <label>Price</label>
                        <span>₱${item.price.toFixed(2)}</span>
                    </div>
                    <div class="item-detail">
                        <label>Date Added</label>
                        <span>${new Date(item.dateAdded).toLocaleDateString()}</span>
                    </div>
                    <div class="item-detail">
                        <label>Total Value</label>
                        <span>₱${(item.quantity * item.price).toFixed(2)}</span>
                    </div>
                </div>
                
                ${item.description ? `<div class="item-description">${this.escapeHtml(item.description)}</div>` : ''}
                
                <div class="item-actions">
                    <button class="btn-buy btn-small buy-btn" data-id="${item.id}" ${item.quantity === 0 ? 'disabled' : ''}>
                        <i class="fas fa-shopping-cart"></i> Buy
                    </button>
                    <button class="btn btn-secondary btn-small edit-btn" data-id="${item.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-danger btn-small delete-btn" data-id="${item.id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `;
    }

    renderItemListCard(item) {
        const isLowStock = item.quantity <= 1;
        const stockClass = isLowStock ? 'low-stock' : '';
        
        return `
            <div class="item-list-card ${stockClass}" data-id="${item.id}">
                <div>
                    <div class="item-name">${this.escapeHtml(item.name)}</div>
                    <div class="item-category">${item.category}</div>
                </div>
                <div class="text-center">
                    <span class="${isLowStock ? 'text-danger' : ''}">${item.quantity}</span>
                </div>
                <div class="text-center">₱${item.price.toFixed(2)}</div>
                <div class="text-center">${new Date(item.dateAdded).toLocaleDateString()}</div>
                <div class="text-center">₱${(item.quantity * item.price).toFixed(2)}</div>
                <div class="item-actions">
                    <button class="btn-buy btn-small buy-btn" data-id="${item.id}" ${item.quantity === 0 ? 'disabled' : ''}>
                        <i class="fas fa-shopping-cart"></i>
                    </button>
                    <button class="btn btn-secondary btn-small edit-btn" data-id="${item.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-small delete-btn" data-id="${item.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    bindItemEvents() {
        // Buy buttons
        document.querySelectorAll('.buy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemId = e.target.closest('[data-id]').dataset.id;
                this.openSalesModal(itemId);
            });
        });

        // Edit buttons
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemId = e.target.closest('[data-id]').dataset.id;
                this.openEditModal(itemId);
            });
        });

        // Delete buttons
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemId = e.target.closest('[data-id]').dataset.id;
                this.openDeleteModal(itemId);
            });
        });
    }

    // Modal Management
    openEditModal(itemId) {
        const item = this.items.find(i => i.id === itemId);
        if (!item) return;

        this.editingItemId = itemId;
        
        // Populate form
        document.getElementById('editItemId').value = item.id;
        document.getElementById('editItemName').value = item.name;
        document.getElementById('editCategory').value = item.category;
        document.getElementById('editQuantity').value = item.quantity;
        document.getElementById('editPrice').value = item.price;
        document.getElementById('editDescription').value = item.description;
        
        document.getElementById('editModal').style.display = 'block';
        document.getElementById('editItemName').focus();
    }

    closeEditModal() {
        document.getElementById('editModal').style.display = 'none';
        this.editingItemId = null;
    }

    openDeleteModal(itemId) {
        const item = this.items.find(i => i.id === itemId);
        if (!item) return;

        this.deletingItemId = itemId;
        document.getElementById('deleteItemName').textContent = item.name;
        document.getElementById('deleteModal').style.display = 'block';
    }

    closeDeleteModal() {
        document.getElementById('deleteModal').style.display = 'none';
        this.deletingItemId = null;
    }

    confirmDelete() {
        if (this.deletingItemId) {
            this.deleteItem(this.deletingItemId);
            this.closeDeleteModal();
        }
    }

    // Sales Management
    openSalesModal(itemId) {
        const item = this.items.find(i => i.id === itemId);
        if (!item || item.quantity === 0) return;

        this.sellingItemId = itemId;
        
        // Populate modal
        document.getElementById('saleItemName').textContent = item.name;
        document.getElementById('saleAvailableQty').textContent = item.quantity;
        document.getElementById('saleItemPrice').textContent = `₱${item.price.toFixed(2)}`;
        document.getElementById('saleItemId').value = item.id;
        document.getElementById('saleQuantity').value = 1;
        document.getElementById('saleQuantity').max = item.quantity;
        
        this.updateSaleSummary();
        document.getElementById('salesModal').style.display = 'block';
        document.getElementById('saleQuantity').focus();
    }

    closeSalesModal() {
        document.getElementById('salesModal').style.display = 'none';
        this.sellingItemId = null;
        document.getElementById('salesForm').reset();
    }

    updateSaleSummary() {
        const item = this.items.find(i => i.id === this.sellingItemId);
        if (!item) return;

        const quantity = parseInt(document.getElementById('saleQuantity').value) || 0;
        const total = quantity * item.price;

        document.getElementById('summaryQty').textContent = quantity;
        document.getElementById('summaryPrice').textContent = `₱${item.price.toFixed(2)}`;
        document.getElementById('summaryTotal').textContent = `₱${total.toFixed(2)}`;
    }

    handleSale(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const saleData = Object.fromEntries(formData);
        
        const item = this.items.find(i => i.id === this.sellingItemId);
        if (!item) return;

        const quantityToSell = parseInt(saleData.quantity);
        
        // Validation
        if (quantityToSell <= 0 || quantityToSell > item.quantity) {
            this.showToast('Invalid quantity!', 'error');
            return;
        }

        // Process sale
        this.processSale(item, quantityToSell);
        this.closeSalesModal();
    }

    processSale(item, quantity) {
        // Create sale record
        const sale = {
            id: this.generateId(),
            itemId: item.id,
            itemName: item.name,
            category: item.category,
            quantity: quantity,
            pricePerItem: item.price,
            totalAmount: quantity * item.price,
            dateTime: new Date().toISOString(),
            timestamp: Date.now()
        };

        // Add to sales array
        this.sales.push(sale);

        // Update item quantity
        const itemIndex = this.items.findIndex(i => i.id === item.id);
        if (itemIndex !== -1) {
            this.items[itemIndex].quantity -= quantity;
            this.items[itemIndex].lastUpdated = new Date().toISOString();
        }

        // Save and update UI
        this.saveToStorage();
        this.renderInventory();
        this.renderSales();
        this.updateStatistics();

        this.showToast(` Sale processed! ${quantity} ${item.name}(s) sold for ₱${(quantity * item.price).toFixed(2)}`, 'success');
    }

    // Enhanced Statistics with animations
    updateStatistics() {
        const totalItems = this.items.length;
        const totalCategories = new Set(this.items.map(item => item.category)).size;
        const totalValue = this.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
        const lowStockItems = this.items.filter(item => item.quantity <= 1).length;
        
        // Sales statistics
        const totalSales = this.sales.length;
        const totalRevenue = this.sales.reduce((sum, sale) => sum + sale.totalAmount, 0);

        // Animate number changes
        this.animateStatChange('totalItems', totalItems);
        this.animateStatChange('totalCategories', totalCategories);
        this.animateStatChange('totalValue', `₱${totalValue.toFixed(2)}`);
        this.animateStatChange('lowStockItems', lowStockItems);
        this.animateStatChange('totalSales', totalSales);
        this.animateStatChange('totalRevenue', `₱${totalRevenue.toFixed(2)}`);
    }

    animateStatChange(elementId, newValue) {
        const element = document.getElementById(elementId);
        if (element.textContent !== newValue.toString()) {
            element.style.transform = 'scale(1.1)';
            element.style.color = '#667eea';
            
            setTimeout(() => {
                element.textContent = newValue;
                element.style.transform = 'scale(1)';
                element.style.color = '';
            }, 150);
        }
    }

    // Sales Rendering
    renderSales() {
        const container = document.getElementById('salesContainer');
        const emptyState = document.getElementById('emptySalesState');
        
        if (this.sales.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        
        // Sort sales by date (newest first)
        const sortedSales = [...this.sales].sort((a, b) => b.timestamp - a.timestamp);
        
        container.innerHTML = sortedSales.map(sale => this.renderSaleRecord(sale)).join('');
    }

    renderSaleRecord(sale) {
        const saleDate = new Date(sale.dateTime);
        const formattedDate = saleDate.toLocaleDateString();
        const formattedTime = saleDate.toLocaleTimeString();
        
        return `
            <div class="sale-record">
                <div class="sale-header">
                    <div class="sale-item-name">${this.escapeHtml(sale.itemName)}</div>
                    <div class="sale-date">${formattedDate} ${formattedTime}</div>
                </div>
                
                <div class="sale-details">
                    <div class="sale-detail">
                        <label>Category</label>
                        <span>${sale.category}</span>
                    </div>
                    <div class="sale-detail">
                        <label>Quantity Sold</label>
                        <span>${sale.quantity}</span>
                    </div>
                    <div class="sale-detail">
                        <label>Price per Item</label>
                        <span>₱${sale.pricePerItem.toFixed(2)}</span>
                    </div>
                    <div class="sale-detail">
                        <label>Total Amount</label>
                        <span class="sale-total">₱${sale.totalAmount.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        `;
    }

    // Sales Management Functions
    exportSales() {
        if (this.sales.length === 0) {
            this.showToast('No sales data to export', 'warning');
            return;
        }

        const salesData = {
            exportDate: new Date().toISOString(),
            totalSales: this.sales.length,
            totalRevenue: this.sales.reduce((sum, sale) => sum + sale.totalAmount, 0),
            sales: this.sales
        };

        const dataStr = JSON.stringify(salesData, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `sari-sari-sales-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        this.showToast('Sales data exported successfully!', 'success');
    }

    clearSales() {
        if (this.sales.length === 0) {
            this.showToast('No sales data to clear', 'warning');
            return;
        }

        if (confirm('Are you sure you want to clear all sales records? This action cannot be undone.')) {
            this.sales = [];
            this.saveToStorage();
            this.renderSales();
            this.showToast('All sales records cleared!', 'warning');
        }
    }

    // Enhanced Storage Management with JSON file support
    saveToStorage() {
        try {
            const inventoryData = {
                items: this.items,
                sales: this.sales,
                lastUpdated: new Date().toISOString(),
                version: '2.0'
            };
            
            // Save to localStorage
            localStorage.setItem('sariSariInventory', JSON.stringify(this.items));
            localStorage.setItem('sariSariSales', JSON.stringify(this.sales));
            localStorage.setItem('sariSariData', JSON.stringify(inventoryData));
            
            // Auto-backup to JSON file every 10 saves
            const saveCount = parseInt(localStorage.getItem('saveCount') || '0') + 1;
            localStorage.setItem('saveCount', saveCount.toString());
            
            if (saveCount % 10 === 0) {
                this.autoBackupToJSON();
            }
            
        } catch (error) {
            this.showToast('Failed to save data to storage', 'error');
            console.error('Storage error:', error);
        }
    }

    loadFromStorage() {
        try {
            // Try to load from enhanced data format first
            const enhancedData = localStorage.getItem('sariSariData');
            if (enhancedData) {
                const data = JSON.parse(enhancedData);
                this.items = data.items || [];
                this.sales = data.sales || [];
                return;
            }
            
            // Fallback to individual storage
            const storedItems = localStorage.getItem('sariSariInventory');
            if (storedItems) {
                this.items = JSON.parse(storedItems);
            }
            
            const storedSales = localStorage.getItem('sariSariSales');
            if (storedSales) {
                this.sales = JSON.parse(storedSales);
            }
        } catch (error) {
            this.showToast('Failed to load data from storage', 'error');
            console.error('Load error:', error);
            this.items = [];
            this.sales = [];
        }
    }

    // Auto-backup to JSON file
    autoBackupToJSON() {
        try {
            const backupData = {
                items: this.items,
                sales: this.sales,
                statistics: {
                    totalItems: this.items.length,
                    totalSales: this.sales.length,
                    totalRevenue: this.sales.reduce((sum, sale) => sum + sale.totalAmount, 0)
                },
                backupDate: new Date().toISOString(),
                version: '2.0'
            };
            
            const dataStr = JSON.stringify(backupData, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `sari-sari-backup-${new Date().toISOString().split('T')[0]}.json`;
            
            // Silent download (no user interaction needed)
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showToast('📁 Auto-backup created successfully!', 'success');
        } catch (error) {
            console.error('Auto-backup failed:', error);
        }
    }

    // Import from JSON file
    importFromJSON(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                
                if (importedData.items && Array.isArray(importedData.items)) {
                    this.items = importedData.items;
                }
                
                if (importedData.sales && Array.isArray(importedData.sales)) {
                    this.sales = importedData.sales;
                }
                
                this.saveToStorage();
                this.renderInventory();
                this.renderSales();
                this.updateStatistics();
                
                this.showToast('✅ Data imported successfully!', 'success');
            } catch (error) {
                this.showToast('❌ Failed to import data. Invalid file format.', 'error');
                console.error('Import error:', error);
            }
        };
        reader.readAsText(file);
    }

    // Export current data to JSON
    exportToJSON() {
        try {
            const exportData = {
                items: this.items,
                sales: this.sales,
                statistics: {
                    totalItems: this.items.length,
                    totalSales: this.sales.length,
                    totalRevenue: this.sales.reduce((sum, sale) => sum + sale.totalAmount, 0)
                },
                exportDate: new Date().toISOString(),
                version: '2.0'
            };
            
            const dataStr = JSON.stringify(exportData, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `sari-sari-export-${new Date().toISOString().split('T')[0]}.json`;
            link.click();
            
            this.showToast('Data exported successfully!', 'success');
        } catch (error) {
            this.showToast('Failed to export data', 'error');
            console.error('Export error:', error);
        }
    }

    // Trigger file import
    triggerImport() {
        document.getElementById('importFileInput').click();
    }

    // Handle file import
    handleFileImport(e) {
        const file = e.target.files[0];
        if (file) {
            this.importFromJSON(file);
        }
        // Reset the input so the same file can be selected again
        e.target.value = '';
    }

    // Sample Data - Remove this to start with empty inventory
    // addSampleData() {
    //     // Start with empty inventory - no sample data
    //     // Users can add their own items
    // }

    // Utility Functions
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 
                    type === 'error' ? 'exclamation-circle' : 
                    'exclamation-triangle';
        
        toast.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 5000);
        
        // Remove on click
        toast.addEventListener('click', () => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        });
    }

    // Clear all data
    clearAllData() {
        if (confirm('Are you sure you want to clear all inventory data? This action cannot be undone.')) {
            this.items = [];
            this.sales = [];
            this.saveToStorage();
            this.renderInventory();
            this.renderSales();
            this.updateStatistics();
            this.showToast('All inventory data cleared!', 'warning');
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.inventoryManager = new InventoryManager();
    
    // Add keyboard shortcut info to console
    console.log('🏪 Sari-Sari Store Inventory System');
    console.log('Keyboard Shortcuts:');
    console.log('• Ctrl/Cmd + K: Focus search');
    console.log('• Escape: Close modals');
    console.log('');
    console.log('Available methods:');
    console.log('• inventoryManager.exportData() - Export inventory');
    console.log('• inventoryManager.clearAllData() - Clear all data');
});

// Service Worker Registration (for offline capability)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
