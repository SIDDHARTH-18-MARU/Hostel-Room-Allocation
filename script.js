document.addEventListener('DOMContentLoaded', () => {

    // --- DATA ---
    let allocations = JSON.parse(localStorage.getItem("allocations")) || [
        { studentName: "John Smith", idNo: "STU-001", email: "john.smith@example.com", roomNo: "A101", date: "2025-09-26" },
        { studentName: "Emily Brown", idNo: "STU-002", email: "emily.brown@example.com", roomNo: "A205", date: "2025-09-27" },
    ];

    // --- DOM ELEMENTS ---
    const tabButtons = document.querySelectorAll(".tab-button");
    const tabContents = document.querySelectorAll(".tab-content");
    const searchInput = document.getElementById("searchInput");
    const allocationForm = document.getElementById("allocationForm");
    const allocationsList = document.getElementById("allocationsList");
    const dateInput = document.getElementById('date');
    
    // --- Set Minimum Date for Date Input ---
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0'); 
    const day = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${year}-${month}-${day}`;

    // --- FUNCTIONS ---

    // --- NEW: Function to generate a new, unique student ID ---
    const generateNewId = () => {
        const prefix = "STU-";
        let maxNum = 0;

        // Find the highest number among existing STU- IDs
        allocations.forEach(a => {
            if (a.idNo.startsWith(prefix)) {
                const num = parseInt(a.idNo.replace(prefix, ""), 10);
                if (num > maxNum) {
                    maxNum = num;
                }
            }
        });

        // The new number is the highest found + 1
        const newNum = maxNum + 1;
        // Format it with leading zeros (e.g., 1 -> "001")
        return `${prefix}${String(newNum).padStart(3, '0')}`;
    };

    const isValidEmail = (email) => {
        const regex = /\S+@\S+\.\S+/;
        return regex.test(email);
    };

    const saveAllocations = () => {
        localStorage.setItem("allocations", JSON.stringify(allocations));
    };
    
    const renderAllocations = (filter = "") => {
        allocationsList.innerHTML = "";
        const filtered = allocations.filter(a =>
            a.studentName.toLowerCase().includes(filter.toLowerCase()) ||
            a.idNo.toLowerCase().includes(filter.toLowerCase()) ||
            a.email.toLowerCase().includes(filter.toLowerCase()) ||
            a.roomNo.toLowerCase().includes(filter.toLowerCase())
        );

        filtered.sort((a, b) => a.studentName.localeCompare(b.studentName));

        document.getElementById("totalAllocations").textContent = allocations.length;
        document.getElementById("buildingsOccupied").textContent = new Set(allocations.map(a => a.roomNo.charAt(0))).size;
        document.getElementById("filteredResults").textContent = filtered.length;
        
        if (filtered.length === 0) {
            allocationsList.innerHTML = `<p class="no-results">No matching allocations found.</p>`;
            return;
        }

        filtered.forEach(a => {
            const card = document.createElement("div");
            card.className = "card";
            card.innerHTML = `
                <div class="card-actions">
                    <button class="edit-btn" title="Edit" onclick="startEdit('${a.idNo}')">✏️</button>
                    <button class="delete-btn" title="Delete" onclick="deleteAllocation('${a.idNo}')">❌</button>
                </div>
                <h3>${a.studentName}</h3>
                <p><b>ID No:</b> ${a.idNo}</p>
                <p><b>Email:</b> ${a.email}</p>
                <p><b>Room:</b> ${a.roomNo}</p>
                <p><small>Allocated on ${a.date}</small></p>
                <span class="status">Active</span>
            `;
            allocationsList.appendChild(card);
        });
    };

    const switchToTab = (tabName) => {
        document.querySelector(`.tab-button[data-tab="${tabName}"]`).click();
    };
    
    // --- GLOBAL FUNCTIONS (accessible from HTML onclick) ---
    
    window.startEdit = (idNo) => {
        const allocationToEdit = allocations.find(a => a.idNo === idNo);
        if (!allocationToEdit) return;

        // Switch tab first so that the click listener's form reset doesn't overwrite our values
        switchToTab('allocate');

        document.getElementById("studentName").value = allocationToEdit.studentName;
        document.getElementById("idNo").value = allocationToEdit.idNo;
        document.getElementById("email").value = allocationToEdit.email;
        document.getElementById("roomNo").value = allocationToEdit.roomNo;
        document.getElementById("date").value = allocationToEdit.date;
        
        document.getElementById("editId").value = idNo;
        document.querySelector("#allocationForm button[type='submit']").textContent = "Update Allocation";
    };

    window.deleteAllocation = (idNo) => {
        if (confirm("Are you sure you want to delete this allocation?")) {
            allocations = allocations.filter(a => a.idNo !== idNo);
            saveAllocations();
            renderAllocations(searchInput.value);
        }
    };

    // --- EVENT LISTENERS ---

    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            tabButtons.forEach(b => b.classList.remove("active"));
            tabContents.forEach(c => c.classList.remove("active"));
            btn.classList.add("active");
            document.getElementById(btn.dataset.tab).classList.add("active");

            // --- NEW: Reset form when switching to "Allocate Room" tab manually ---
            if (btn.dataset.tab === 'allocate') {
                allocationForm.reset();
                document.getElementById("editId").value = "";
                document.querySelector("#allocationForm button[type='submit']").textContent = "Allocate Room";
            }
        });
    });

    searchInput.addEventListener("input", e => {
        renderAllocations(e.target.value);
    });

    allocationForm.addEventListener("submit", e => {
        e.preventDefault();
        const email = document.getElementById("email").value;

        if (!isValidEmail(email)) {
            alert("Please enter a valid email address.");
            return; 
        }
        
        const editingId = document.getElementById("editId").value;
        let idNo;

        if (editingId) {
            // EDIT mode: Keep the existing ID
            idNo = document.getElementById("idNo").value;
        } else {
            // ADD mode: Generate a new ID
            idNo = generateNewId();
        }
        
        const allocationData = {
            studentName: document.getElementById("studentName").value,
            idNo: idNo, // Use the determined ID
            email: email, 
            roomNo: document.getElementById("roomNo").value,
            date: document.getElementById("date").value,
        };

        if (editingId) {
            const index = allocations.findIndex(a => a.idNo === editingId);
            if (index !== -1) {
                allocations[index] = allocationData;
            }
            alert("Allocation updated successfully!");
        } else {
            allocations.push(allocationData);
            alert(`Room allocated successfully! New Student ID is ${idNo}`);
        }

        saveAllocations();
        
        allocationForm.reset();
        document.getElementById("editId").value = "";
        document.querySelector("#allocationForm button[type='submit']").textContent = "Allocate Room";

        renderAllocations();
        switchToTab('allocations');
    });

    // --- INITIAL RENDER ---
    renderAllocations();

});