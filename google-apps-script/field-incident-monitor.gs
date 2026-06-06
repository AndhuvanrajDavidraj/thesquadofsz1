// Database ID from your URL
const DB_SHEET_ID = '1b8CkR2Majq2ykP2dFL_EvyCOzZbBmTZDysnmCaaqLrk';

/**
 * 1. MAIN ENTRY POINT
 */
function doGet() {
  const htmlContent = `
  <!DOCTYPE html>
  <html>
    <head>
      <base target="_top">
      <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
      <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
      <style>
        body { background-color: #f4f7f9; font-family: 'Inter', sans-serif; padding: 20px; }
        .main-card { 
          max-width: 1200px; margin: 20px auto; background: white; 
          padding: 30px; border-radius: 16px; 
          box-shadow: 0 10px 30px rgba(0,0,0,0.05); border: 1px solid #e1e8ed;
        }
        .form-label { font-weight: 600; color: #495057; font-size: 0.85rem; text-transform: uppercase; }
        .form-control, .form-select { border-radius: 8px; padding: 10px; border: 1px solid #ced4da; }
        .readonly-input { background-color: #e9ecef !important; font-weight: 500; color: #495057; }
        .btn-submit { background: #007bff; border: none; padding: 12px; font-weight: 700; border-radius: 8px; transition: 0.3s; }
        
        /* Table Styling */
        .table th { background-color: #f8f9fa; font-size: 0.85rem; text-transform: uppercase; color: #495057; }
        .table td { vertical-align: middle; font-size: 0.85rem; }
        .status-select { font-weight: bold; border-radius: 6px; border: 1px solid #ccc; padding: 4px 8px; cursor: pointer; font-size: 0.85rem; }
        .pending-select { border-radius: 6px; border: 1px solid #ccc; padding: 4px 8px; cursor: pointer; font-size: 0.85rem; width: 100%; }
        .status-open { background-color: #fff3cd; color: #856404; }
        .status-progress { background-color: #cce5ff; color: #004085; }
        .status-resolved { background-color: #d4edda; color: #155724; }
        .aging-badge { font-size: 0.8rem; padding: 6px 10px; border-radius: 6px; }
        
        .filter-box { background: #f8f9fa; padding: 15px; border-radius: 10px; margin-bottom: 20px; border: 1px solid #e9ecef;}
        
        .clickable-count { color: #007bff; font-weight: bold; cursor: pointer; text-decoration: underline; }
        .clickable-count:hover { color: #0056b3; }

        #loader {
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background: rgba(255,255,255,0.9); display: flex; flex-direction: column;
          justify-content: center; align-items: center; z-index: 9999;
        }
        .spinner { width: 40px; height: 40px; border: 4px solid #f3f3f3; border-top: 4px solid #007bff; border-radius: 50%; animation: spin 1s linear infinite; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      </style>
    </head>
    <body>

      <div id="loader">
        <div class="spinner"></div>
        <p class="mt-3 fw-bold text-secondary" id="loader-text">Syncing Field Data...</p>
      </div>

      <div class="container-fluid">
        <div class="main-card">
          <h3 class="fw-bold text-dark text-center mb-4">Field Issue Portal</h3>

          <ul class="nav nav-pills mb-4 justify-content-center" id="appTabs" role="tablist">
            <li class="nav-item" role="presentation">
              <button class="nav-link active fw-bold" id="form-tab" data-bs-toggle="pill" data-bs-target="#form-pane" type="button" role="tab">Log New Issue</button>
            </li>
            <li class="nav-item" role="presentation">
              <button class="nav-link fw-bold" id="dashboard-tab" data-bs-toggle="pill" data-bs-target="#dashboard-pane" type="button" role="tab" onclick="loadComplaints()">Track Issues</button>
            </li>
            <li class="nav-item" role="presentation">
              <button class="nav-link fw-bold" id="summary-tab" data-bs-toggle="pill" data-bs-target="#summary-pane" type="button" role="tab" onclick="loadComplaints()">Summary</button>
            </li>
            <li class="nav-item" role="presentation">
              <button class="nav-link fw-bold" id="monthly-tab" data-bs-toggle="pill" data-bs-target="#monthly-pane" type="button" role="tab" onclick="loadComplaints()">Monthly Report</button>
            </li>
          </ul>

          <div class="tab-content" id="appTabsContent">
            
            <!-- LOG ISSUE TAB -->
            <div class="tab-pane fade show active" id="form-pane" role="tabpanel">
              <form id="issueForm">
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Area Incharge (Employee ID)</label>
                    <select class="form-select" id="employee" onchange="updateDealers()" required>
                      <option value="">-- Select Employee ID --</option>
                    </select>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Dealer Name</label>
                    <select class="form-select" id="dealer" onchange="fillDealerDetails()" disabled required>
                      <option value="">-- Waiting for Employee --</option>
                    </select>
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Territory (TTY)</label>
                    <input type="text" id="tty" class="form-control readonly-input" readonly placeholder="Auto-filled">
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Zone / Area</label>
                    <input type="text" id="zone" class="form-control readonly-input" readonly placeholder="Auto-filled">
                  </div>
                </div>

                <hr>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Category</label>
                    <select class="form-select" id="category" required>
                      <option value="">-- Select Category --</option>
                      <option value="Billing & Invoicing">Billing & Invoicing</option>
                      <option value="Dispatch & Delivery">Dispatch & Delivery</option>
                      <option value="Spares Shortage">Spares Shortage</option>
                      <option value="Service Support">Service Support</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label">Priority</label>
                    <select class="form-select" id="priority">
                      <option value="High">🔴 High</option>
                      <option value="Medium" selected>🟡 Medium</option>
                      <option value="Low">🟢 Low</option>
                    </select>
                  </div>
                </div>

                <div class="mb-4">
                  <label class="form-label">Issue Description</label>
                  <textarea class="form-control" id="description" rows="3" placeholder="Describe the problem..." required></textarea>
                </div>

                <button type="submit" id="submitBtn" class="btn btn-primary btn-submit w-100 text-white">Submit Log</button>
              </form>
            </div>

            <!-- DASHBOARD TAB -->
            <div class="tab-pane fade" id="dashboard-pane" role="tabpanel">
              
              <div class="filter-box">
                <div class="row g-2 align-items-center">
                  <div class="col-md-3">
                    <label class="form-label mb-1">Search</label>
                    <input type="text" id="searchFilter" class="form-control form-control-sm" placeholder="Search Dealer/Description" onkeyup="applyFilters()">
                  </div>
                  <div class="col-md-2">
                    <label class="form-label mb-1">Status</label>
                    <select id="statusFilter" class="form-select font-bold" onchange="applyFilters()">
                      <option value="All">All</option>
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                  <div class="col-md-3">
                    <label class="form-label mb-1">Pending With</label>
                    <select id="pendingFilter" class="form-select font-bold" onchange="applyFilters()">
                      <option value="All">All Teams</option>
                      <option value="Unassigned">Unassigned</option>
                      <option value="Operations Team">Operations Team</option>
                      <option value="Billing Team">Billing Team</option>
                      <option value="Transport Team">Transport Team</option>
                      <option value="HO Team">HO Team</option>
                      <option value="Zonal Manager">Zonal Manager</option>
                      <option value="Regional Manager">Regional Manager</option>
                      <option value="Alternate Planner">Alternate Planner</option>
                    </select>
                  </div>
                  <div class="col-md-4 text-end mt-4">
                    <button class="btn btn-sm btn-outline-secondary" onclick="loadComplaints()">🔄 Refresh</button>
                    <button class="btn btn-sm btn-primary ms-2" onclick="triggerMail()">📧 Send Mail</button>
                  </div>
                </div>
              </div>

              <div class="table-responsive">
                <table class="table table-hover table-bordered" id="complaintsTable">
                  <thead>
                    <tr>
                      <th>Dates</th>
                      <th>Dealer</th>
                      <th>Category & Priority</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th>Pending With</th>
                      <th>Aging</th>
                    </tr>
                  </thead>
                  <tbody id="complaintsBody">
                    <tr><td colspan="7" class="text-center text-muted">Loading data...</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- SUMMARY TAB -->
            <div class="tab-pane fade" id="summary-pane" role="tabpanel">
              <div class="table-responsive">
                <table class="table table-hover table-bordered" id="summaryTable">
                  <thead>
                    <tr>
                      <th>Area Incharge</th>
                      <th class="text-center">Open</th>
                      <th class="text-center">In Progress</th>
                      <th class="text-center">Resolved</th>
                      <th class="text-center">Total Issues</th>
                    </tr>
                  </thead>
                  <tbody id="summaryBody">
                    <tr><td colspan="5" class="text-center text-muted">Loading summary...</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- MONTHLY REPORT TAB -->
            <div class="tab-pane fade" id="monthly-pane" role="tabpanel">
              <div class="filter-box">
                <div class="row align-items-end">
                  <div class="col-md-3">
                    <label class="form-label mb-1">Financial Year Filter</label>
                    <select id="fyFilter" class="form-select form-select-sm" onchange="renderMonthlyReport()">
                      <option value="24-25">2024 - 2025</option>
                      <option value="25-26" selected>2025 - 2026</option>
                      <option value="26-27">2026 - 2027</option>
                    </select>
                  </div>
                  <div class="col-md-9 text-end mt-3 mt-md-0">
                    <button class="btn btn-sm btn-primary" onclick="triggerMail()">📧 Send Mail</button>
                  </div>
                </div>
              </div>
              <div class="table-responsive">
                <table class="table table-hover table-bordered table-sm" id="monthlyTable">
                  <thead class="table-light">
                    <tr>
                      <th class="align-middle">Area Incharge</th>
                      <th class="align-middle">Month</th>
                      <th class="text-center">Created</th>
                      <th class="text-center">Resolved</th>
                      <th class="text-center text-muted font-bold">Cum. Created (FY)</th>
                      <th class="text-center text-muted font-bold">Cum. Resolved (FY)</th>
                      <th class="text-center text-primary font-bold">Total Pending</th>
                    </tr>
                  </thead>
                  <tbody id="monthlyBody">
                    <tr><td colspan="7" class="text-center text-muted">Loading monthly report...</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      </div>

      <!-- MODAL FOR SUMMARY DETAILS -->
      <div class="modal fade" id="summaryModal" tabindex="-1" aria-labelledby="summaryModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title fw-bold" id="summaryModalLabel">Issue Details</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <div class="table-responsive">
                <table class="table table-bordered table-sm">
                  <thead class="table-light">
                    <tr>
                      <th style="width: 30%">Dealer</th>
                      <th style="width: 70%">Issue Description</th>
                    </tr>
                  </thead>
                  <tbody id="modalDetailsBody">
                    <!-- Populated via JS -->
                  </tbody>
                </table>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
            </div>
          </div>
        </div>
      </div>

      <script>
        let masterMapping = {};
        let allComplaints = []; 

        // --- INITIAL LOAD ---
        window.addEventListener('load', function() {
          google.script.run
            .withSuccessHandler(function(data) {
              masterMapping = data;
              const empSelect = document.getElementById('employee');
              Object.keys(masterMapping).sort().forEach(id => {
                const opt = document.createElement('option');
                opt.value = id;
                opt.text = id + " - " + masterMapping[id].name;
                empSelect.add(opt);
              });
              document.getElementById('loader').style.display = 'none';
            })
            .getMappingData();
        });

        // --- FORM LOGIC ---
        function updateDealers() {
          const empId = document.getElementById('employee').value;
          const dealerSelect = document.getElementById('dealer');
          dealerSelect.innerHTML = '<option value="">-- Select Dealer --</option>';
          dealerSelect.disabled = !empId;
          document.getElementById('tty').value = "";
          document.getElementById('zone').value = "";

          if (empId && masterMapping[empId]) {
            masterMapping[empId].dealers.forEach((d, index) => {
              const opt = document.createElement('option');
              opt.value = index; 
              opt.text = d.code + " - " + d.name;
              dealerSelect.add(opt);
            });
          }
        }

        function fillDealerDetails() {
          const empId = document.getElementById('employee').value;
          const dIndex = document.getElementById('dealer').value;
          if(empId && dIndex !== "") {
            const dealer = masterMapping[empId].dealers[dIndex];
            document.getElementById('tty').value = dealer.tty;
            document.getElementById('zone').value = dealer.zone;
          }
        }

        document.getElementById('issueForm').addEventListener('submit', function(e) {
          e.preventDefault();
          const btn = document.getElementById('submitBtn');
          btn.disabled = true;
          document.getElementById('loader-text').innerText = "Saving Complaint...";
          document.getElementById('loader').style.display = 'flex';

          const payload = {
            employee: document.getElementById('employee').options[document.getElementById('employee').selectedIndex].text,
            dealer: document.getElementById('dealer').options[document.getElementById('dealer').selectedIndex].text,
            tty: document.getElementById('tty').value,
            zone: document.getElementById('zone').value,
            category: document.getElementById('category').value,
            priority: document.getElementById('priority').value,
            description: document.getElementById('description').value
          };

          google.script.run
            .withSuccessHandler(function(response) {
              document.getElementById('loader').style.display = 'none';
              alert(response);
              document.getElementById('issueForm').reset();
              updateDealers();
              btn.disabled = false;
            })
            .saveComplaint(payload);
        });

        // --- DASHBOARD & SUMMARY LOGIC ---
        function loadComplaints() {
          const tbody = document.getElementById('complaintsBody');
          tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Fetching records...</td></tr>';
          
          google.script.run
            .withSuccessHandler(function(records) {
              allComplaints = records; 
              applyFilters(); 
              renderSummary();
              renderMonthlyReport(); // Initialize Monthly Tab
            })
            .getComplaintsList();
        }

        function applyFilters() {
          const searchTerm = document.getElementById('searchFilter').value.toLowerCase();
          const statusFilter = document.getElementById('statusFilter').value;
          const pendingFilter = document.getElementById('pendingFilter').value;

          const filteredRecords = allComplaints.filter(rec => {
            const matchesSearch = rec.dealer.toLowerCase().includes(searchTerm) || rec.description.toLowerCase().includes(searchTerm);
            const matchesStatus = (statusFilter === "All") || (rec.status === statusFilter);
            const matchesPending = (pendingFilter === "All") || (rec.pendingWith === pendingFilter);
            
            return matchesSearch && matchesStatus && matchesPending;
          });

          renderTable(filteredRecords);
        }

        function renderTable(records) {
          const tbody = document.getElementById('complaintsBody');
          tbody.innerHTML = '';
          
          if(records.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No records match your filters.</td></tr>';
            return;
          }

          const pendingOptions = [
            "Unassigned", "Operations Team", "Billing Team", "Transport Team", 
            "HO Team", "Zonal Manager", "Regional Manager", "Alternate Planner"
          ];

          records.forEach((rec) => {
            let statusClass = "status-open";
            if(rec.status === "In Progress") statusClass = "status-progress";
            if(rec.status === "Resolved") statusClass = "status-resolved";

            let badgeColor = rec.aging > 7 && rec.status !== "Resolved" ? "bg-danger" : 
                             rec.aging > 3 && rec.status !== "Resolved" ? "bg-warning text-dark" : "bg-secondary";

            let pendingHtml = pendingOptions.map(opt => 
              `<option value="${opt}" ${rec.pendingWith === opt ? 'selected' : ''}>${opt}</option>`
            ).join('');

            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td style="white-space: nowrap;">
                <small class="text-muted">Created:</small><br><strong>\${rec.date}</strong>
                \${rec.resolvedDate ? \`<br><small class="text-muted mt-1 d-block">Resolved:</small><strong>\${rec.resolvedDate}</strong>\` : ''}
              </td>
              <td><strong>\${rec.dealer}</strong><br><small class="text-muted">\${rec.incharge}</small></td>
              <td><strong>\${rec.category}</strong><br><small>\${rec.priority}</small></td>
              <td style="max-width: 250px;">\${rec.description}</td>
              <td>
                <select class="status-select \${statusClass}" onchange="updateStatus(this, \${rec.rowNum}, \${rec.id})">
                  <option value="Open" \${rec.status === 'Open' ? 'selected' : ''}>Open</option>
                  <option value="In Progress" \${rec.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                  <option value="Resolved" \${rec.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                </select>
              </td>
              <td>
                <select class="pending-select" onchange="updatePending(this, \${rec.rowNum}, \${rec.id})">
                  \${pendingHtml}
                </select>
              </td>
              <td class="text-center">
                <span class="badge aging-badge \${badgeColor}">\${rec.aging} Days</span>
              </td>
            `;
            tbody.appendChild(tr);
          });
        }

        // --- SUMMARY & POPUP LOGIC ---
        function renderSummary() {
          const summaryBody = document.getElementById('summaryBody');
          summaryBody.innerHTML = '';
          
          let stats = {};
          
          allComplaints.forEach(rec => {
            if (!stats[rec.incharge]) {
              stats[rec.incharge] = { 'Open': 0, 'In Progress': 0, 'Resolved': 0, 'Total': 0 };
            }
            if (stats[rec.incharge][rec.status] !== undefined) {
              stats[rec.incharge][rec.status]++;
            }
            stats[rec.incharge]['Total']++;
          });

          const inchargeKeys = Object.keys(stats).sort();
          if (inchargeKeys.length === 0) {
             summaryBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No summary data available.</td></tr>';
             return;
          }

          inchargeKeys.forEach(incharge => {
            const data = stats[incharge];
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td class="fw-bold">\${incharge}</td>
              <td class="text-center">
                \${data['Open'] > 0 ? \`<span class="clickable-count" onclick="openSummaryModal('\${incharge}', 'Open')">\${data['Open']}</span>\` : 0}
              </td>
              <td class="text-center">
                \${data['In Progress'] > 0 ? \`<span class="clickable-count" onclick="openSummaryModal('\${incharge}', 'In Progress')">\${data['In Progress']}</span>\` : 0}
              </td>
              <td class="text-center">
                \${data['Resolved'] > 0 ? \`<span class="clickable-count" onclick="openSummaryModal('\${incharge}', 'Resolved')">\${data['Resolved']}</span>\` : 0}
              </td>
              <td class="text-center fw-bold text-secondary">\${data['Total']}</td>
            `;
            summaryBody.appendChild(tr);
          });
        }

        function openSummaryModal(incharge, status) {
          const modalTitle = document.getElementById('summaryModalLabel');
          const modalBody = document.getElementById('modalDetailsBody');
          
          modalTitle.innerText = `\${status} Issues - \${incharge}`;
          modalBody.innerHTML = '';

          const filtered = allComplaints.filter(rec => rec.incharge === incharge && rec.status === status);

          filtered.forEach(rec => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td class="fw-bold">\${rec.dealer}</td>
              <td>\${rec.description}</td>
            `;
            modalBody.appendChild(tr);
          });

          const summaryModal = new bootstrap.Modal(document.getElementById('summaryModal'));
          summaryModal.show();
        }

        // --- MONTHLY REPORT LOGIC ---
        function getFY(timestamp) {
          if (!timestamp) return null;
          const dateObj = new Date(timestamp);
          const year = dateObj.getFullYear();
          const month = dateObj.getMonth(); // 0 = Jan, 3 = Apr
          
          if (month >= 3) {
            return `\${String(year).slice(-2)}-\\${String(year + 1).slice(-2)}`;
          } else {
            return `\${String(year - 1).slice(-2)}-\\${String(year).slice(-2)}`;
          }
        }

        function renderMonthlyReport() {
          const tbody = document.getElementById('monthlyBody');
          tbody.innerHTML = '';
          const selectedFY = document.getElementById('fyFilter').value;
          
          // Financial Year Months (April -> March)
          const months = [
            { index: 3, name: "Apr" }, { index: 4, name: "May" }, { index: 5, name: "Jun" },
            { index: 6, name: "Jul" }, { index: 7, name: "Aug" }, { index: 8, name: "Sep" },
            { index: 9, name: "Oct" }, { index: 10, name: "Nov" }, { index: 11, name: "Dec" },
            { index: 0, name: "Jan" }, { index: 1, name: "Feb" }, { index: 2, name: "Mar" }
          ];

          let empStats = {};
          
          // Scaffold object structure for each employee
          allComplaints.forEach(rec => {
             if (!empStats[rec.incharge]) {
                empStats[rec.incharge] = {};
                months.forEach(m => empStats[rec.incharge][m.name] = { created: 0, resolved: 0 });
             }
          });

          // Aggregate created/resolved values into the correct months based on FY
          allComplaints.forEach(rec => {
             const emp = rec.incharge;
             
             if (rec.timestamp) {
               if (getFY(rec.timestamp) === selectedFY) {
                 const cMonthName = new Date(rec.timestamp).toLocaleString('default', { month: 'short' });
                 if(empStats[emp][cMonthName]) empStats[emp][cMonthName].created++;
               }
             }

             if (rec.status === "Resolved" && rec.resolvedTimestamp) {
               if (getFY(rec.resolvedTimestamp) === selectedFY) {
                 const rMonthName = new Date(rec.resolvedTimestamp).toLocaleString('default', { month: 'short' });
                 if(empStats[emp][rMonthName]) empStats[emp][rMonthName].resolved++;
               }
             }
          });

          const empKeys = Object.keys(empStats).sort();
          if(empKeys.length === 0) {
             tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No monthly data available.</td></tr>';
             return;
          }

          empKeys.forEach(emp => {
             // Calculate carried-over initial backlog from BEFORE the selected financial year
             let fyStartYear = 2000 + parseInt(selectedFY.split("-")[0]);
             let fyStartDate = new Date(fyStartYear, 3, 1); // April 1st of FY start year
             
             let initialBacklog = 0;
             let totalCumCreated = 0; 
             let totalCumResolved = 0;

             allComplaints.forEach(rec => {
                if (rec.incharge === emp && rec.timestamp) {
                   let cDate = new Date(rec.timestamp);
                   if (cDate < fyStartDate) {
                      if (rec.status !== "Resolved") {
                         initialBacklog++;
                      } else if (rec.resolvedTimestamp) {
                         let rDate = new Date(rec.resolvedTimestamp);
                         // If it was resolved on or after FY start date, it was pending at the start of FY
                         if (rDate >= fyStartDate) initialBacklog++;
                      }
                   }
                }
             });

             let currentPending = initialBacklog;
             let empRowSpanHtml = `<td rowspan="12" class="fw-bold align-middle bg-white">\${emp}</td>`;
             
             months.forEach((m, index) => {
                const data = empStats[emp][m.name];
                
                totalCumCreated += data.created;
                totalCumResolved += data.resolved;
                currentPending += (data.created - data.resolved);

                const tr = document.createElement('tr');
                tr.innerHTML = `
                   \${index === 0 ? empRowSpanHtml : ''}
                   <td>\${m.name}</td>
                   <td class="text-center">\${data.created > 0 ? data.created : '-'}</td>
                   <td class="text-center text-success">\${data.resolved > 0 ? data.resolved : '-'}</td>
                   <td class="text-center text-muted bg-light">\${totalCumCreated}</td>
                   <td class="text-center text-muted bg-light">\${totalCumResolved}</td>
                   <td class="text-center fw-bold \${currentPending > 0 ? 'text-primary' : 'text-success'}">\${currentPending}</td>
                `;
                tbody.appendChild(tr);
             });
          });
        }

        // --- SEND EMAIL LOGIC ---
        function triggerMail() {
          const email = prompt("Enter email address to receive the full data report:");
          if (!email) return;

          document.getElementById('loader-text').innerText = "Generating & Sending Email...";
          document.getElementById('loader').style.display = 'flex';

          google.script.run
            .withSuccessHandler(function() {
              document.getElementById('loader').style.display = 'none';
              alert("Email sent successfully to " + email);
            })
            .withFailureHandler(function(err) {
              document.getElementById('loader').style.display = 'none';
              alert("Failed to send email: " + err.message);
            })
            .sendAllDataMail(email);
        }

        function updateStatus(selectElement, rowNum, id) {
          const newStatus = selectElement.value;
          selectElement.disabled = true;
          
          google.script.run
            .withSuccessHandler(() => { 
              selectElement.disabled = false;
              loadComplaints();
            })
            .withFailureHandler(() => { alert("Failed to update status."); selectElement.disabled = false; })
            .updateComplaintField(rowNum, 9, newStatus); 
        }

        function updatePending(selectElement, rowNum, id) {
          const newPending = selectElement.value;
          const rec = allComplaints.find(r => r.id === id);
          if (rec) rec.pendingWith = newPending;

          selectElement.disabled = true;
          google.script.run
            .withSuccessHandler(() => { selectElement.disabled = false; })
            .withFailureHandler(() => { alert("Failed to update team."); selectElement.disabled = false; })
            .updateComplaintField(rowNum, 10, newPending);
        }
      </script>
    </body>
  </html>
  `;
  
  return HtmlService.createHtmlOutput(htmlContent)
      .setTitle('Field Dashboard')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * 2. BACKEND: DATA MAPPING (For Form)
 */
function getMappingData() {
  const ss = SpreadsheetApp.openById(DB_SHEET_ID);
  const mapping = {};
  const empData = ss.getSheetByName("Employees").getRange(2, 1, ss.getSheetByName("Employees").getLastRow() - 1, 5).getValues();
  empData.forEach(row => {
    if (row[4] === "Active") mapping[row[0].toString().trim()] = { name: row[1], dealers: [] };
  });

  const dealerData = ss.getSheetByName("Dealer Data").getRange(2, 1, ss.getSheetByName("Dealer Data").getLastRow() - 1, 6).getValues();
  dealerData.forEach(row => {
    const empIdInDealer = row[5].toString().trim();
    if (mapping[empIdInDealer]) {
      mapping[empIdInDealer].dealers.push({ code: row[0], name: row[1], tty: row[3], zone: row[4] });
    }
  });
  return mapping;
}

/**
 * 3. BACKEND: SAVE NEW COMPLAINT
 */
function saveComplaint(f) {
  const ss = SpreadsheetApp.openById(DB_SHEET_ID);
  let sheet = ss.getSheetByName("Complaints") || ss.insertSheet("Complaints");
  
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Timestamp", "Incharge", "Dealer", "TTY", "Zone", "Category", "Priority", "Description", "Status", "Pending With", "Resolved Date"]);
    sheet.getRange("A1:K1").setFontWeight("bold").setBackground("#f8f9fa");
  }
  
  sheet.appendRow([new Date(), f.employee, f.dealer, f.tty, f.zone, f.category, f.priority, f.description, "Open", "Unassigned", ""]);
  return "✅ Complaint logged successfully!";
}

/**
 * 4. BACKEND: FETCH COMPLAINTS & CALCULATE AGING
 */
function getComplaintsList() {
  const ss = SpreadsheetApp.openById(DB_SHEET_ID);
  const sheet = ss.getSheetByName("Complaints");
  if (!sheet || sheet.getLastRow() < 2) return [];

  const rawData = sheet.getDataRange().getValues(); 
  const displayData = sheet.getDataRange().getDisplayValues(); 
  const records = [];
  
  const now = new Date();

  for (let i = 1; i < rawData.length; i++) {
    const createdDate = rawData[i][0]; 
    const status = displayData[i][8] || "Open";
    const resolvedDateObj = rawData[i][10]; 
    
    let agingDays = 0;
    if (createdDate instanceof Date) {
      const endDate = (status === "Resolved" && resolvedDateObj instanceof Date) ? resolvedDateObj : now;
      const diffTime = endDate.getTime() - createdDate.getTime();
      agingDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)); 
    }

    records.push({
      id: i, 
      rowNum: i + 1, 
      date: displayData[i][0].split(" ")[0], 
      timestamp: createdDate instanceof Date ? createdDate.getTime() : null, // Added for precise reporting
      resolvedDate: (resolvedDateObj instanceof Date) ? Utilities.formatDate(resolvedDateObj, Session.getScriptTimeZone(), "MM/dd/yyyy") : "",
      resolvedTimestamp: resolvedDateObj instanceof Date ? resolvedDateObj.getTime() : null, // Added for precise reporting
      incharge: displayData[i][1],
      dealer: displayData[i][2],
      category: displayData[i][5],
      priority: displayData[i][6],
      description: displayData[i][7],
      status: status,
      pendingWith: displayData[i][9] || "Unassigned",
      aging: agingDays >= 0 ? agingDays : 0
    });
  }
  
  return records.reverse();
}

/**
 * 5. BACKEND: UPDATE STATUS & PENDING
 */
function updateComplaintField(rowNum, colNum, newValue) {
  const ss = SpreadsheetApp.openById(DB_SHEET_ID);
  const sheet = ss.getSheetByName("Complaints");
  
  sheet.getRange(rowNum, colNum).setValue(newValue);
  
  if (colNum === 9) {
    if (newValue === "Resolved") {
      sheet.getRange(rowNum, 11).setValue(new Date());
    } else {
      sheet.getRange(rowNum, 11).clearContent();
    }
  }
  return "Success";
}

/**
 * 6. BACKEND: SEND ALL DATA VIA EMAIL
 */
function sendAllDataMail(emailAddress) {
  const records = getComplaintsList();
  
  if (records.length === 0) {
    MailApp.sendEmail({
      to: emailAddress,
      subject: "Field Issues Report - " + new Date().toLocaleDateString(),
      body: "There are currently no logged complaints in the system."
    });
    return;
  }

  // Construct an HTML Email Body
  let html = "<h2>Field Issues Master Report</h2>";
  html += "<p>Here is the full export of all issues tracked in the portal.</p>";
  
  html += "<table style='width:100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px;' border='1' cellpadding='8'>";
  html += "<tr style='background-color:#f8f9fa;'>";
  html += "<th style='text-align:left;'>Date</th>";
  html += "<th style='text-align:left;'>Area Incharge</th>";
  html += "<th style='text-align:left;'>Dealer</th>";
  html += "<th style='text-align:left;'>Category</th>";
  html += "<th style='text-align:left;'>Status</th>";
  html += "<th style='text-align:left;'>Pending With</th>";
  html += "<th style='text-align:left;'>Aging (Days)</th>";
  html += "<th style='text-align:left;'>Description</th>";
  html += "</tr>";
  
  records.forEach(rec => {
    let rowStyle = "";
    if(rec.status === "Open") rowStyle = "background-color: #fff3cd;";
    if(rec.status === "Resolved") rowStyle = "background-color: #d4edda;";
    if(rec.status === "In Progress") rowStyle = "background-color: #cce5ff;";

    html += `<tr style="${rowStyle}">
      <td>${rec.date}</td>
      <td>${rec.incharge}</td>
      <td>${rec.dealer}</td>
      <td>${rec.category}</td>
      <td><strong>${rec.status}</strong></td>
      <td>${rec.pendingWith}</td>
      <td style="text-align:center;">${rec.aging}</td>
      <td>${rec.description}</td>
    </tr>`;
  });
  
  html += "</table>";
  
  MailApp.sendEmail({
    to: emailAddress,
    subject: "Field Issues Report - " + new Date().toLocaleDateString(),
    htmlBody: html
  });
}
