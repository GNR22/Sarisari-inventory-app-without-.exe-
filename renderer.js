const fs = require('fs');
const path = require('path');

class InventoryManager {
    constructor() {
        this.dataFile = path.join(__dirname, 'inventory.json');
        this.inventory = this.loadInventory();
        this.init();
    }

    loadInventory() {
        try {
            if (fs.existsSync(this.dataFile)) {
                return JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));
            }
        } catch (error) {
            console.error('Error loading inventory:', error);
        }
        return [];
    }

    saveInventory() {
        try {
            fs.writeFileSync(this.dataFile, JSON.stringify(this.inventory, null, 2));
        } catch (error) {
            console.error('Error saving inventory:', error);
        }
    }

    init() {
        this.setupEventListeners();
        this.renderInventory();
        this.updateSummary();
    }

    setupEventListeners() {
        document.getElementById('productForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addProduct();
        });

        document.getElementById('searchInput').addEventListener('input', () => {
            this.renderInventory();
        });

        document.getElementById('categoryFilter').addEventListener('change', () => {
            this.renderInventory();
        });
    }

    addProduct() {
        const name = document.getElementById('productName').value.trim();
        const price = parseFloat(document.getElementById('productPrice').value);
        const quantity = parseInt(document.getElementById('productQuantity').value);
        const category = document.getElementById('productCategory').value.trim() || 'Others';

        if (name && !isNaN(price) && !isNaN(quantity)) {
            const product = {
                id: Date.now(),
                name,
                price,
                quantity,
                category,
                dateAdded: new Date().toISOString()
            };

            this.inventory.push(product);
            this.saveInventory();
            this.renderInventory();
            this.updateSummary();
            this.clearForm();
        }
    }

    deleteProduct(id) {
        if (confirm('Are you sure you want to delete this product?')) {
            this.inventory = this.inventory.filter(product => product.id !== id);
            this.saveInventory();
            this.renderInventory();
            this.updateSummary();
        }
    }

    editProduct(id) {
        const product = this.inventory.find(p => p.id === id);
        if (product) {
            document.getElementById('productName').value = product.name;
            document.getElementById('productPrice').value = product.price;
            document.getElementById('productQuantity').value = product.quantity;
            document.getElementById('productCategory').value = product.category;

            // Remove the product being edited
            this.inventory = this.inventory.filter(p => p.id !== id);
            this.saveInventory();
            this.renderInventory();
            this.updateSummary();
        }
    }

    clearForm() {
        document.getElementById('productForm').reset();
    }

    getFilteredInventory() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;

        return this.inventory.filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(searchTerm);
            const matchesCategory = !categoryFilter || product.category === categoryFilter;
            return matchesSearch && matchesCategory;
        });
    }

    renderInventory() {
        const inventoryList = document.getElementById('inventoryList');
        const filteredInventory = this.getFilteredInventory();

        if (filteredInventory.length === 0) {
            inventoryList.innerHTML = `
                <div class="empty-state">
                    <h3>No products found</h3>
                    <p>Add some products to get started!</p>
                </div>
            `;
            return;
        }

        inventoryList.innerHTML = filteredInventory.map(product => `
            <div class="product-item ${product.quantity <= 5 ? 'low-stock' : ''}">
                <div class="product-info">
                    <h4>${product.name}</h4>
                    <span class="category">${product.category}</span>
                </div>
                <div class="stock-info">
                    <div class="price">₱${product.price.toFixed(2)}</div>
                    <div class="quantity">Stock: ${product.quantity}</div>
                    ${product.quantity <= 5 ? '<div class="low-stock-warning">Low Stock!</div>' : ''}
                </div>
                <div class="actions">
                    <button class="edit-btn" onclick="inventoryManager.editProduct(${product.id})">Edit</button>
                    <button class="delete-btn" onclick="inventoryManager.deleteProduct(${product.id})">Delete</button>
                </div>
            </div>
        `).join('');
    }

    updateSummary() {
        const totalProducts = this.inventory.length;
        const totalValue = this.inventory.reduce((sum, product) => sum + (product.price * product.quantity), 0);
        const lowStockCount = this.inventory.filter(product => product.quantity <= 5).length;

        document.getElementById('totalProducts').textContent = totalProducts;
        document.getElementById('totalValue').textContent = `₱${totalValue.toFixed(2)}`;
        document.getElementById('lowStockCount').textContent = lowStockCount;
    }
}

// Initialize the inventory manager when the page loads
const inventoryManager = new InventoryManager();