// community-details.js
// Handles Create Event button permissions and modal logic for community details page

// Check if already initialized to prevent duplicate declarations
if (typeof window.lazyLoadingInitialized === 'undefined') {
  window.lazyLoadingInitialized = true;

  // Loading Spinner Component
  function LoadingSpinner(size = "md", text = "Loading...") {
    const sizeClasses = {
      sm: "w-4 h-4",
      md: "w-8 h-8", 
      lg: "w-12 h-12",
      xl: "w-16 h-16"
    };
    
    return `
      <div class="flex flex-col items-center justify-center p-8">
        <div class="${sizeClasses[size]} animate-spin rounded-full border-4 border-gray-700 border-t-blue-500"></div>
        <p class="text-gray-400 mt-4 text-lg">${text}</p>
      </div>
    `;
  }

  // Loading Skeleton for Community Overview
  function CommunityOverviewSkeleton() {
    return `
      <div class="card text-center mb-8 animate-pulse">
        <div class="w-5/6 max-w-96 h-96 mx-auto rounded-t-lg bg-gray-700 mb-6"></div>
        <div class="h-12 bg-gray-700 rounded mb-4 mx-auto w-96"></div>
        <div class="flex flex-wrap justify-center gap-3 mb-4">
          <div class="h-8 bg-gray-700 rounded-full w-24"></div>
          <div class="h-8 bg-gray-700 rounded-full w-32"></div>
          <div class="h-8 bg-gray-700 rounded-full w-20"></div>
        </div>
        <div class="h-6 bg-gray-700 rounded mb-4 mx-auto w-3/4"></div>
        <div class="h-6 bg-gray-700 rounded mb-4 mx-auto w-2/3"></div>
        <div class="h-6 bg-gray-700 rounded mb-4 mx-auto w-1/2"></div>
        <div class="h-8 bg-gray-700 rounded mb-4 mx-auto w-48"></div>
      </div>
    `;
  }

  // Loading Skeleton for Stats Section
  function StatsSkeleton() {
    return `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        ${Array.from({ length: 3 }).map(() => `
          <div class="bg-gray-800 rounded-lg p-6 border border-gray-700 shadow-lg animate-pulse">
            <div class="flex items-center space-x-4">
              <div class="bg-gray-700 p-3 rounded-lg w-12 h-12"></div>
              <div>
                <div class="h-8 bg-gray-700 rounded w-20 mb-2"></div>
                <div class="h-4 bg-gray-700 rounded w-32"></div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // Loading Skeleton for Departments Section
  function DepartmentsSkeleton() {
    return `
      <div class="card">
        <div class="flex items-center justify-between mb-6">
          <div class="h-8 bg-gray-700 rounded w-48"></div>
          <div class="h-12 bg-gray-700 rounded w-48"></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
          ${Array.from({ length: 4 }).map(() => `
            <div class="relative block bg-gray-800 rounded-lg shadow p-6 border border-gray-700 animate-pulse">
              <div class="w-full h-40 bg-gray-700 rounded mb-4"></div>
              <div class="h-8 bg-gray-700 rounded mb-3 w-3/4"></div>
              <div class="h-4 bg-gray-700 rounded mb-3 w-full"></div>
              <div class="h-4 bg-gray-700 rounded w-1/2"></div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // Loading Skeleton for Events Section
  function EventsSkeleton() {
    return `
      <div class="card">
        <div class="flex items-center justify-between mb-6">
          <div class="h-8 bg-gray-700 rounded w-32"></div>
          <div class="h-12 bg-gray-700 rounded w-48"></div>
        </div>
        <ul class="text-left mx-auto max-w-4xl">
          ${Array.from({ length: 2 }).map(() => `
            <li class="mb-6 p-6 rounded bg-gray-800 border border-gray-700 flex flex-col sm:flex-row items-start gap-6 animate-pulse">
              <div class="w-40 h-32 bg-gray-700 rounded mb-4 sm:mb-0"></div>
              <div class="flex-1">
                <div class="h-8 bg-gray-700 rounded mb-3 w-3/4"></div>
                <div class="h-4 bg-gray-700 rounded mb-3 w-1/2"></div>
                <div class="h-4 bg-gray-700 rounded mb-3 w-full"></div>
                <div class="h-4 bg-gray-700 rounded w-2/3"></div>
              </div>
            </li>
          `).join('')}
        </ul>
      </div>
    `;
  }

  // Lazy Loading Manager
  class LazyLoadingManager {
    constructor() {
      this.loadingStates = {
        overview: false,
        stats: false,
        departments: false,
        events: false
      };
      this.originalContent = {};
      this.init();
    }

    init() {
      // Store original content and check what needs loading
      this.storeOriginalContent();
      
      // Only show loading for sections that are actually loading asynchronously
      this.checkForAsyncContent();
    }

    storeOriginalContent() {
      // Store original content for sections that might be replaced
      const sections = [
        { id: 'community-overview', key: 'overview' },
        { selector: '.grid.grid-cols-1.md\\:grid-cols-3.gap-6.mb-8', key: 'stats' },
        { id: 'departments-section', key: 'departments' },
        { id: 'events-section', key: 'events' }
      ];

      sections.forEach(section => {
        const element = section.id ? 
          document.getElementById(section.id) : 
          document.querySelector(section.selector);
        
        if (element) {
          this.originalContent[section.key] = element.innerHTML;
        }
      });
    }

    checkForAsyncContent() {
      // Check if departments section is empty or loading
      const departmentsSection = document.getElementById('departments-section');
      if (departmentsSection) {
        const cardContent = departmentsSection.querySelector('.card');
        if (cardContent && (!cardContent.innerHTML.trim() || cardContent.innerHTML.includes('Loading'))) {
          this.loadingStates.departments = true;
          this.showDepartmentsSkeleton();
          setTimeout(() => this.loadDepartments(), 600);
        }
      }

      // Check if events section is empty or loading
      const eventsSection = document.getElementById('events-section');
      if (eventsSection) {
        const cardContent = eventsSection.querySelector('.card');
        if (cardContent && (!cardContent.innerHTML.trim() || cardContent.innerHTML.includes('Loading'))) {
          this.loadingStates.events = true;
          this.showEventsSkeleton();
          setTimeout(() => this.loadEvents(), 900);
        }
      }

      // For overview and stats, just add a subtle loading effect without replacing content
      setTimeout(() => this.addLoadingEffect('overview'), 100);
      setTimeout(() => this.addLoadingEffect('stats'), 300);
    }

    showDepartmentsSkeleton() {
      const departmentsSection = document.getElementById('departments-section');
      if (departmentsSection) {
        const cardContent = departmentsSection.querySelector('.card');
        if (cardContent) {
          cardContent.innerHTML = DepartmentsSkeleton();
        }
      }
    }

    showEventsSkeleton() {
      const eventsSection = document.getElementById('events-section');
      if (eventsSection) {
        const cardContent = eventsSection.querySelector('.card');
        if (cardContent) {
          cardContent.innerHTML = EventsSkeleton();
        }
      }
    }

    addLoadingEffect(section) {
      // Add a subtle loading effect without replacing content
      const element = this.getSectionElement(section);
      if (element) {
        element.style.opacity = '0.7';
        element.style.transition = 'opacity 0.3s ease';
        
        setTimeout(() => {
          element.style.opacity = '1';
        }, 200);
      }
    }

    getSectionElement(section) {
      switch(section) {
        case 'overview':
          return document.getElementById('community-overview');
        case 'stats':
          return document.querySelector('.grid.grid-cols-1.md\\:grid-cols-3.gap-6.mb-8');
        case 'departments':
          return document.getElementById('departments-section');
        case 'events':
          return document.getElementById('events-section');
        default:
          return null;
      }
    }

    async loadDepartments() {
      try {
        // Simulate loading time for departments
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Restore original content or show empty state
        const departmentsSection = document.getElementById('departments-section');
        if (departmentsSection) {
          const cardContent = departmentsSection.querySelector('.card');
          if (cardContent) {
            if (this.originalContent.departments && this.originalContent.departments.trim()) {
              cardContent.innerHTML = this.originalContent.departments;
            } else {
              cardContent.innerHTML = `
                <div class="flex items-center justify-between mb-6">
                  <h2 class="text-3xl font-semibold">Departments</h2>
                </div>
                <p class="text-gray-400 text-lg">No departments listed.</p>
              `;
            }
          }
        }
        
        this.loadingStates.departments = false;
      } catch (error) {
        console.error('Error loading departments:', error);
        this.loadingStates.departments = false;
      }
    }

    async loadEvents() {
      try {
        // Simulate loading time for events
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Restore original content or show empty state
        const eventsSection = document.getElementById('events-section');
        if (eventsSection) {
          const cardContent = eventsSection.querySelector('.card');
          if (cardContent) {
            if (this.originalContent.events && this.originalContent.events.trim()) {
              cardContent.innerHTML = this.originalContent.events;
            } else {
              cardContent.innerHTML = `
                <div class="flex items-center justify-between mb-6">
                  <h2 class="text-3xl font-semibold">Events</h2>
                </div>
                <p class="text-gray-400 text-lg">No events listed.</p>
              `;
            }
          }
        }
        
        this.loadingStates.events = false;
      } catch (error) {
        console.error('Error loading events:', error);
        this.loadingStates.events = false;
      }
    }

    getCommunityIdFromUrl() {
      const pathParts = window.location.pathname.split('/');
      return pathParts[pathParts.length - 1];
    }

    // Check if all sections are loaded
    isAllLoaded() {
      return Object.values(this.loadingStates).every(state => !state);
    }
  }

  // Initialize lazy loading when DOM is ready
  document.addEventListener('DOMContentLoaded', function() {
    // Initialize lazy loading manager
    window.lazyLoadingManager = new LazyLoadingManager();
  });
}

// Usage: Call setupCreateEventButton(userId, roles) after DOM is ready

function userCanManageEvents(userId, roles) {
  if (!userId || !Array.isArray(roles)) return false;
  for (let i = 0; i < roles.length; i++) {
    const role = roles[i];
    if (Array.isArray(role.members) && role.members.includes(userId)) {
      if (Array.isArray(role.permissions)) {
        for (let j = 0; j < role.permissions.length; j++) {
          const perm = role.permissions[j];
          if (
            (perm.name === "administrator" && perm.enabled === true) ||
            (perm.name === "manage community events" && perm.enabled === true)
          ) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

function setupCreateEventButton(userId, roles) {
  const btn = document.getElementById('createEventBtn');
  const noPermBtn = document.getElementById('noEventPermissionBtn');
  if (userCanManageEvents(userId, roles)) {
    if (btn) btn.style.display = '';
    if (noPermBtn) noPermBtn.style.display = 'none';
  } else {
    if (btn) btn.style.display = 'none';
    if (noPermBtn) noPermBtn.style.display = '';
  }
}

window.openCreateEventModal = function() {
  // TODO: Implement create event modal
  alert('Create Event modal will be implemented next');
};
// openNoEventPermissionModal is defined in the EJS file

// --- Department Pagination (AJAX) ---
document.addEventListener('DOMContentLoaded', function() {
  const deptSection = document.querySelector('.card h2.text-xl.font-semibold')?.closest('.card');
  if (!deptSection) return;
  const urlParams = new URLSearchParams(window.location.search);
  const hash = window.location.pathname.split('/').pop();
  function updateDepartments(page) {
    const reqUrl = `/community/${hash}?deptPage=${page}`;
    fetch(reqUrl, { headers: { 'X-Requested-With': 'XMLHttpRequest' } })
      .then(res => res.text())
      .then(html => {
        // Parse the returned HTML and extract the departments card
        const temp = document.createElement('div');
        temp.innerHTML = html;
        const newCard = temp.querySelector('.card h2.text-xl.font-semibold')?.closest('.card');
        if (newCard && deptSection.parentNode) {
          deptSection.parentNode.replaceChild(newCard, deptSection);
          attachPaginationHandlers();
        }
      });
  }
  function attachPaginationHandlers() {
    const prevBtn = deptSection.querySelector('form[action] button[type="submit"], form button[type="submit"]:first-of-type');
    const nextBtn = deptSection.querySelector('form[action] ~ form button[type="submit"], form + form button[type="submit"]');
    const prevForm = deptSection.querySelector('form');
    const nextForm = deptSection.querySelectorAll('form')[1];
    if (prevForm) {
      prevForm.onsubmit = function(e) {
        e.preventDefault();
        const page = parseInt(prevForm.querySelector('input[name="deptPage"]').value, 10);
        if (page >= 1) updateDepartments(page);
      };
    }
    if (nextForm) {
      nextForm.onsubmit = function(e) {
        e.preventDefault();
        const page = parseInt(nextForm.querySelector('input[name="deptPage"]').value, 10);
        updateDepartments(page);
      };
    }
  }
  attachPaginationHandlers();
});

// Handles the Request to Join logic for the community details page

// Global variables for join request functionality
let joinRequestLoading = false;

// Toggling between "can request" and "pending" used to be a full page reload,
// which repainted everything twice per request/cancel cycle. Both states are now
// rendered by community-details.ejs and this just flips which one is visible.
//
// Nothing here rebuilds the next-steps panel: it is server-rendered, branching on
// the resolved Discord invite and the owner's joining steps, and duplicating that
// in JS is what the reload was avoiding in the first place.
function setJoinPendingState(pending) {
  [
    ['joinPromptBlock', !pending],
    ['joinPendingBlock', pending],
    ['joinPendingBadge', pending],
    ['deptJoinBtn', !pending],
    ['deptCancelBtn', pending],
  ].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.hidden = !pair[1];
  });
}
window.setJoinPendingState = setJoinPendingState;

// Cancel a pending community join request
async function cancelJoinRequest() {
  if (joinRequestLoading) return;
  joinRequestLoading = true;

  const userId = window.dbUser && window.dbUser._id;
  const communityId = window.communityId;
  const apiUrl = window.API_URL || 'https://police-cad-app-api-bc6d659b60b3.herokuapp.com';

  try {
    const res = await fetch(`${apiUrl}/api/v1/user/${userId}/pending-community-request`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ communityId: communityId }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Failed to cancel request.');
    }

    // Show success toast
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-message');
    if (toast && toastMsg) {
      toastMsg.textContent = 'Join request cancelled.';
      toast.style.display = 'block';
      setTimeout(() => { toast.style.display = 'none'; }, 2500);
    }

    // One toggle instead of hand-patching buttons and reloading. The previous
    // version swapped the two buttons but left the pending badge and next-steps
    // panel on screen, so until the reload landed the page told the member to go
    // join a Discord and wait for a request they had just cancelled.
    setJoinPendingState(false);
  } catch (err) {
    alert('Error: ' + (err.message || 'Failed to cancel request.'));
  } finally {
    joinRequestLoading = false;
  }
}

// Cancel a pending department join request
async function cancelDepartmentJoinRequest(departmentId) {
  if (joinRequestLoading) return;
  joinRequestLoading = true;

  const userId = window.dbUser && window.dbUser._id;
  const communityId = window.communityId;
  const apiUrl = window.API_URL || 'https://police-cad-app-api-bc6d659b60b3.herokuapp.com';

  try {
    const res = await fetch(`${apiUrl}/api/v1/user/${userId}/pending-department-request`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ communityId: communityId, departmentId: departmentId }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Failed to cancel request.');
    }

    // Show success toast
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-message');
    if (toast && toastMsg) {
      toastMsg.textContent = 'Department join request cancelled.';
      toast.style.display = 'block';
      setTimeout(() => { toast.style.display = 'none'; }, 2500);
    }

    // Find the department card and swap button back to "Request to Join"
    const deptCard = document.querySelector(`[data-dept-id="${departmentId}"]`);
    if (deptCard) {
      const cancelBtn = deptCard.querySelector('button[onclick*="cancelDepartmentJoinRequest"]');
      if (cancelBtn) {
        const deptName = (deptCard.getAttribute('data-dept-name') || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        cancelBtn.setAttribute('style', 'color: #3b82f6; background: rgba(59, 130, 246, 0.1);');
        cancelBtn.setAttribute('onclick', `event.stopPropagation(); openRequestJoinDepartmentModal('${departmentId}', '${deptName}');`);
        cancelBtn.innerHTML = 'Request to Join';
      }
    }
  } catch (err) {
    alert('Error: ' + (err.message || 'Failed to cancel request.'));
  } finally {
    joinRequestLoading = false;
  }
}

// Send join request notification to admins/managers
async function sendJoinRequestNotification(communityId, user) {
  const apiUrl = window.API_URL || 'https://police-cad-app-api-bc6d659b60b3.herokuapp.com';
  try {
    // Fetch community details to get roles and permissions
    const res = await fetch(`${apiUrl}/api/v1/community/${communityId}`);
    if (!res.ok) throw new Error('Failed to fetch community details');
    const community = await res.json();

    // Get unique user IDs of roles with "manage members" or "administrator" permissions
    const roleUserIds = (community.community.roles || [])
      .filter((role) =>
        (role.permissions || []).some(
          (permission) =>
            (permission.name === "manage members" ||
              permission.name === "administrator") &&
            permission.enabled
        )
      )
      .flatMap((role) => role.members);

    // Always include the community owner
    const ownerID = community.community.ownerID;
    const userIds = [...new Set([...roleUserIds, ...(ownerID ? [ownerID] : [])])];

    // Send notification to each user
    for (const recipientId of userIds) {
      // Same-origin: this server sends it as the logged-in user.
      await fetch(`/api/v1/users/notifications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sentFromID: user._id,
          sentToID: recipientId,
          type: "join_request",
          data1: communityId,
          data2: community.community.name,
          message: `has requested to join`,
        }),
      });
    }
  } catch (error) {
    console.error("Error sending join request notification:", error);
  }
}

// Department Join Request Functions
async function sendUserPendingDepartmentRequest(communityId, departmentId, userId) {
  const apiUrl = window.API_URL || 'https://police-cad-app-api-bc6d659b60b3.herokuapp.com';
  try {
    const response = await fetch(`${apiUrl}/api/v1/user/${userId}/pending-department-request`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ communityId, departmentId }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(
        `Failed to send pending department request. \n\nMessage: ${data.message}. \nCode: ${response.status}`
      );
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error sending pending department request:", error);
    throw error;
  }
}

async function sendJoinDepartmentRequestNotification(communityId, departmentId, user) {
  const apiUrl = window.API_URL || 'https://police-cad-app-api-bc6d659b60b3.herokuapp.com';
  try {
    // Fetch community details to get roles and permissions
    const communityRes = await fetch(`${apiUrl}/api/v1/community/${communityId}`);
    if (!communityRes.ok) throw new Error('Failed to fetch community details');
    const community = await communityRes.json();

    // Fetch department details
    const departmentRes = await fetch(`${apiUrl}/api/v1/community/${communityId}/departments/${departmentId}`);
    if (!departmentRes.ok) throw new Error('Failed to fetch department details');
    const department = await departmentRes.json();

    // Get unique user IDs of roles with "manage members" or "administrator" permissions
    const roleUserIds = (community.community.roles || [])
      .filter((role) =>
        (role.permissions || []).some(
          (permission) =>
            (permission.name === "manage members" ||
              permission.name === "administrator") &&
            permission.enabled
        )
      )
      .flatMap((role) => role.members);

    // Always include the community owner
    const ownerID = community.community.ownerID;
    const userIds = [...new Set([...roleUserIds, ...(ownerID ? [ownerID] : [])])];

    // Send notification to each user
    for (const recipientId of userIds) {
      // Same-origin: this server sends it as the logged-in user.
      await fetch(`/api/v1/users/notifications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sentFromID: user._id,
          sentToID: recipientId,
          type: "join_request",
          data1: communityId,
          data2: community?.community?.name,
          data3: departmentId,
          data4: department?.department?.name,
          message: `has requested to join`,
        }),
      });
    }
  } catch (error) {
    console.error("Error sending join request notification:", error);
    throw error;
  }
}

// Department Join Request Handler
async function handleDepartmentJoinRequest(communityId, departmentId) {
  // Store the department info for the modal
  window.currentDepartmentRequest = { communityId, departmentId };
  
  // Show the department join request modal
  const modal = document.getElementById('departmentJoinRequestModal');
  if (modal) {
    modal.style.display = 'flex';
  }
}

// Handle department join request confirmation
async function confirmDepartmentJoinRequest() {
  if (joinRequestLoading) return;
  
  const { communityId, departmentId } = window.currentDepartmentRequest || {};
  if (!communityId || !departmentId) {
    showToast('Error: Invalid department request data', 3000);
    return;
  }
  
  joinRequestLoading = true;
  
  // Update modal button state
  const confirmBtn = document.getElementById('departmentJoinRequestModalConfirm');
  const errorDiv = document.getElementById('departmentJoinRequestError');
  
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Requesting...';
  }
  
  if (errorDiv) {
    errorDiv.style.display = 'none';
    errorDiv.textContent = '';
  }
  
  try {
    await sendUserPendingDepartmentRequest(communityId, departmentId, userId);
    await sendJoinDepartmentRequestNotification(communityId, departmentId, window.dbUser);
    
    // Close modal and show success
    closeDepartmentJoinRequestModal();
    showToast('Department join request sent!', 2500);
    
    // Update UI to show pending state
    updateDepartmentJoinButton(departmentId, 'Pending');
  } catch (error) {
    console.error("Error sending department join request:", error);
    
    if (errorDiv) {
      errorDiv.textContent = error.message || 'Failed to send department join request.';
      errorDiv.style.display = 'block';
    }
    
    showToast('Error: ' + (error.message || 'Failed to send department join request.'), 3000);
  } finally {
    joinRequestLoading = false;
    
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = 'Request to Join';
    }
  }
}

// Close department join request modal
function closeDepartmentJoinRequestModal() {
  const modal = document.getElementById('departmentJoinRequestModal');
  if (modal) {
    modal.style.display = 'none';
  }
  
  // Clear stored department request data
  window.currentDepartmentRequest = null;
  
  // Reset error display
  const errorDiv = document.getElementById('departmentJoinRequestError');
  if (errorDiv) {
    errorDiv.style.display = 'none';
    errorDiv.textContent = '';
  }
}

// Helper function to update department join button state
function updateDepartmentJoinButton(departmentId, status) {
  const joinButton = document.querySelector(`[data-department-id="${departmentId}"].department-join-btn`);
  
  if (joinButton) {
    if (status === 'Pending') {
      joinButton.disabled = true;
      joinButton.textContent = '✓ Requested';
      joinButton.classList.remove('bg-purple-600', 'hover:bg-purple-700');
      joinButton.classList.add('bg-green-600', 'cursor-not-allowed');
      joinButton.removeAttribute('onclick');
      
      // Remove any existing status text first
      const existingStatusText = joinButton.parentNode.parentNode.querySelector('.request-status-text');
      if (existingStatusText) {
        existingStatusText.remove();
      }
      
      // Add a small tooltip or status text
      const statusText = document.createElement('div');
      statusText.className = 'request-status-text text-xs text-green-400 text-center absolute bottom-0 left-4 right-4 z-30';
      statusText.textContent = 'Request sent to administrators';
      
      // Insert the status text as a sibling to the button container (at the card level)
      joinButton.parentNode.parentNode.appendChild(statusText);
    } else if (status === 'Loading') {
      joinButton.disabled = true;
      joinButton.textContent = 'Checking...';
      joinButton.classList.remove('bg-purple-600', 'hover:bg-purple-700');
      joinButton.classList.add('bg-gray-500', 'cursor-not-allowed');
      joinButton.removeAttribute('onclick');
    } else if (status === 'Ready') {
      joinButton.disabled = false;
      joinButton.textContent = 'Request Access';
      joinButton.classList.remove('bg-gray-500', 'cursor-not-allowed');
      joinButton.classList.add('bg-purple-600', 'hover:bg-purple-700');
      joinButton.setAttribute('onclick', `event.stopPropagation(); handleDepartmentJoinRequest('${window.communityId}', '${departmentId}')`);
      
      // Remove any existing status text
      const existingStatusText = joinButton.parentNode.parentNode.querySelector('.request-status-text');
      if (existingStatusText) {
        existingStatusText.remove();
      }
    }
  }
}

  // Check user's department status on page load
  async function checkUserDepartmentStatus() {
    if (!window.userId || !window.communityId) {
      return;
    }
    
    try {
      // First, set all department join buttons to loading state
      const allJoinButtons = document.querySelectorAll('.department-join-btn');
      allJoinButtons.forEach(button => {
        const departmentId = button.getAttribute('data-department-id');
        if (departmentId) {
          updateDepartmentJoinButton(departmentId, 'Loading');
        }
      });
      
      // Fetch community details to check department member status
      const response = await fetch(`${API_URL}/api/v1/community/${window.communityId}`);
      if (!response.ok) {
        // Set all buttons back to ready state if fetch fails
        allJoinButtons.forEach(button => {
          const departmentId = button.getAttribute('data-department-id');
          if (departmentId) {
            updateDepartmentJoinButton(departmentId, 'Ready');
          }
        });
        return;
      }
      
      const community = await response.json();
      const departments = community.community?.departments || [];
      
      // Check each department for pending requests
      departments.forEach(department => {
        const members = department.members || [];
        const userMember = members.find(member => member.userID === window.userId);
        
        if (userMember && userMember.status === 'pending') {
          updateDepartmentJoinButton(department._id, 'Pending');
        } else {
          // User hasn't requested this department yet, set to ready
          updateDepartmentJoinButton(department._id, 'Ready');
        }
      });
      
    } catch (error) {
      // Set all buttons back to ready state if there's an error
      const allJoinButtons = document.querySelectorAll('.department-join-btn');
      allJoinButtons.forEach(button => {
        const departmentId = button.getAttribute('data-department-id');
        if (departmentId) {
          updateDepartmentJoinButton(departmentId, 'Ready');
        }
      });
    }
  }
  
  // Expose department join request function globally
  window.handleDepartmentJoinRequest = handleDepartmentJoinRequest;
  window.confirmDepartmentJoinRequest = confirmDepartmentJoinRequest;
  window.closeDepartmentJoinRequestModal = closeDepartmentJoinRequestModal;
  
  // Add event listeners for department join request modal
  document.addEventListener('DOMContentLoaded', function() {
    const modalClose = document.getElementById('departmentJoinRequestModalClose');
    const modalCancel = document.getElementById('departmentJoinRequestModalCancel');
    const modalConfirm = document.getElementById('departmentJoinRequestModalConfirm');
    
    if (modalClose) modalClose.onclick = closeDepartmentJoinRequestModal;
    if (modalCancel) modalCancel.onclick = closeDepartmentJoinRequestModal;
    if (modalConfirm) modalConfirm.onclick = confirmDepartmentJoinRequest;
    
    // Check user's department status on page load
    checkUserDepartmentStatus();
  });
  
  // Modal functions
  window.closePrivateDepartmentModal = function() {
    const modal = document.getElementById('privateDepartmentModal');
    if (modal) modal.style.display = 'none';
  };
  
  window.closeMemberOnlyModal = function() {
    const modal = document.getElementById('memberOnlyModal');
    if (modal) modal.style.display = 'none';
  };
  
  window.showComingSoon = function() {
    alert('This feature is coming soon!');
  };

  // ===== INVITE CODES MANAGEMENT =====
  
  // Global variables for invite codes
  let inviteCodesList = [];
  const API_URL = window.API_URL || 'https://police-cad-app-api-bc6d659b60b3.herokuapp.com';

  // Why a request failed. Invite codes go through our own Express routes, which
  // answer with a top-level { message } of their own but forward the Go API's
  // { response: { message } } verbatim, so both shapes have to be read. Never
  // throws: a non-JSON body degrades to the status instead of leaking a parse
  // error into the message.
  async function inviteCodeErrorReason(response) {
    try {
      const data = await response.json();
      return (data && data.response && data.response.message)
        || (data && data.message)
        || (data && data.error)
        || `HTTP ${response.status}`;
    } catch (parseError) {
      return `HTTP ${response.status}`;
    }
  }

  // Open invite codes modal
  window.openInviteCodesModal = function() {
    const modal = document.getElementById('inviteCodesModal');
    if (modal) {
      modal.style.display = 'flex';
      document.body.classList.add('modal-open');
      
      // Auto-generate and fill invite code (like mobile app)
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      document.getElementById('inviteCodeInput').value = code;
      
      loadInviteCodes();
    }
  };
  
  // Close invite codes modal
  window.closeInviteCodesModal = function() {
    const modal = document.getElementById('inviteCodesModal');
    if (modal) {
      modal.style.display = 'none';
      document.body.classList.remove('modal-open');
    }
  };
  
  // Show no permission modal
  window.showNoInviteCodesPermissionModal = function() {
    const modal = document.getElementById('noInviteCodesPermissionModal');
    if (modal) {
      modal.style.display = 'flex';
      document.body.classList.add('modal-open');
    }
  };
  
  // Close no permission modal
  window.closeNoInviteCodesPermissionModal = function() {
    const modal = document.getElementById('noInviteCodesPermissionModal');
    if (modal) {
      modal.style.display = 'none';
      document.body.classList.remove('modal-open');
    }
  };

  // Show invite code success modal
  window.showInviteCodeSuccessModal = function(code, link) {
    const modal = document.getElementById('inviteCodeSuccessModal');
    if (modal) {
      // Update the code and link in the modal
      document.getElementById('successCode').textContent = code;
      document.getElementById('successLink').textContent = link;
      
      // Show the modal
      modal.style.display = 'flex';
      document.body.classList.add('modal-open');
    }
  };

  // Close invite code success modal
  window.closeInviteCodeSuccessModal = function() {
    const modal = document.getElementById('inviteCodeSuccessModal');
    if (modal) {
      modal.style.display = 'none';
      document.body.classList.remove('modal-open');
    }
    
    // Always generate a new code when closing the success modal
    const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    document.getElementById('inviteCodeInput').value = newCode;
  };

  // Copy success code to clipboard
  window.copySuccessCode = function() {
    const code = document.getElementById('successCode').textContent;
    const button = event.target.closest('button');
    
    // Try modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(code).then(() => {
        showCopyFeedback(button);
      }).catch(err => {
        console.error('Clipboard API failed:', err);
        fallbackCopyToClipboard(code, button);
      });
    } else {
      // Fallback for older browsers or non-secure contexts
      fallbackCopyToClipboard(code, button);
    }
  };

  // Copy success link to clipboard
  window.copySuccessLink = function() {
    const link = document.getElementById('successLink').textContent;
    const button = event.target.closest('button');
    
    // Try modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(() => {
        showCopyFeedback(button);
      }).catch(err => {
        console.error('Clipboard API failed:', err);
        fallbackCopyToClipboard(link, button);
      });
    } else {
      // Fallback for older browsers or non-secure contexts
      fallbackCopyToClipboard(link, button);
    }
  };

  // Show copy feedback animation
  function showCopyFeedback(button) {
    const originalText = button.innerHTML;
    button.innerHTML = '<i class="fa fa-check"></i>';
    button.style.background = '#48bb78';
    setTimeout(() => {
      button.innerHTML = originalText;
      button.style.background = '#4a5568';
    }, 1000);
  }

  // Fallback copy method for older browsers
  function fallbackCopyToClipboard(text, button) {
    try {
      // Create a temporary textarea element
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      // Try to copy using execCommand
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      
      if (successful) {
        showCopyFeedback(button);
      } else {
        throw new Error('execCommand failed');
      }
    } catch (err) {
      console.error('Fallback copy failed:', err);
      // Show a custom toast instead of browser alert
      showCustomToast('Unable to copy automatically. Please select and copy manually.', 'warning');
    }
  }

  // Custom toast notification function
  function showCustomToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === 'warning' ? '#f59e0b' : type === 'error' ? '#ef4444' : '#3b82f6'};
      color: white;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
      z-index: 10000;
      max-width: 300px;
      font-size: 0.875rem;
      font-weight: 500;
      opacity: 0;
      transform: translateX(100%);
      transition: all 0.3s ease;
    `;
    toast.textContent = message;
    
    // Add to page
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 4000);
  }

  // Create another invite code
  window.createAnotherCode = function() {
    // Close success modal
    closeInviteCodeSuccessModal();
    
    // Reset form to defaults
    document.getElementById('expireAfterSelect').value = '7d';
    document.getElementById('maxUsesSelect').value = '0';
    
    // Note: closeInviteCodeSuccessModal() already generates a new code
  };
  
  // Generate random invite code (matches mobile app logic)
  window.generateInviteCode = function() {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    document.getElementById('inviteCodeInput').value = code;
    return code;
  };
  
  // Create invite code (matches mobile app logic)
  window.createInviteCode = async function() {
    let code = document.getElementById('inviteCodeInput').value.trim();
    const expireAfter = document.getElementById('expireAfterSelect').value;
    const maxUsesValue = document.getElementById('maxUsesSelect').value;
    
    // Generate code if empty (matches mobile app behavior)
    if (!code) {
      code = Math.random().toString(36).substring(2, 8).toUpperCase();
      document.getElementById('inviteCodeInput').value = code;
    }
    
    // Calculate expiration date (matches mobile app logic)
    let expiresAt = null;
    if (expireAfter !== 'never') {
      const now = new Date();
      const timeMap = {
        '30m': 30 * 60 * 1000,
        '1h': 60 * 60 * 1000,
        '6h': 6 * 60 * 60 * 1000,
        '12h': 12 * 60 * 60 * 1000,
        '1d': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000
      };
      
      if (timeMap[expireAfter]) {
        expiresAt = new Date(now.getTime() + timeMap[expireAfter]).toISOString();
      }
    }
    
    // Handle max uses (API expects 0 for "No limit")
    const maxUses = maxUsesValue === '0' ? 0 : parseInt(maxUsesValue);
    
    // Get community ID from EJS globals (same as other functions in this file)
    const communityId = window?.communityId || (typeof COMMUNITY_ID !== 'undefined' ? COMMUNITY_ID : null) || (window.community && window.community._id) || null;

    if (!communityId) {
      alert('Error: Missing community information');
      return;
    }

    try {
      // Through our own server route, which names the creator from the session.
      // See the "Invite codes" block in app/routes.js.
      const response = await fetch(`/community/${communityId}/invite-codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          code: code,
          maxUses: maxUses,
          expiresAt: expiresAt
        })
      });

      if (!response.ok) {
        throw new Error(await inviteCodeErrorReason(response));
      }

      const data = await response.json();
      
      // Generate TinyURL link (matches mobile app)
      const baseUrl = window.location.origin;
      const inviteUrl = `${baseUrl}/join/${code}`;
      
      // Show success with custom modal
      const link = `https://tinyurl.com/linescad/${code}`;
      showInviteCodeSuccessModal(code, link);
      
      // Reload invite codes list
      loadInviteCodes();
      
    } catch (error) {
      console.error('Error creating invite code:', error);
      alert('Error creating invite code: ' + error.message);
    }
  };
  
  // Load existing invite codes with pagination
  async function loadInviteCodes(page = 1, limit = 10) {
    const loadingDiv = document.getElementById('inviteCodesLoading');
    const emptyDiv = document.getElementById('inviteCodesEmpty');
    const listDiv = document.getElementById('inviteCodesList');
    
    // Show loading state
    loadingDiv.style.display = 'block';
    emptyDiv.style.display = 'none';
    listDiv.style.display = 'none';
    
    try {
      const response = await fetch(`/community/${communityId}/invite-codes?page=${page}&limit=${limit}`, {
        method: 'GET',
        credentials: 'same-origin'
      });

      if (response.ok) {
        const data = await response.json();
        displayInviteCodes(data.inviteCodes, data.pagination);
      } else {
        throw new Error(await inviteCodeErrorReason(response));
      }
    } catch (error) {
      console.error('Error loading invite codes:', error);
      loadingDiv.style.display = 'none';
      emptyDiv.style.display = 'block';
      listDiv.style.display = 'none';
    }
  }

  // Display invite codes with pagination
  function displayInviteCodes(inviteCodes, pagination) {
    const loadingDiv = document.getElementById('inviteCodesLoading');
    const emptyDiv = document.getElementById('inviteCodesEmpty');
    const listDiv = document.getElementById('inviteCodesList');
    
    if (inviteCodes.length === 0) {
      loadingDiv.style.display = 'none';
      emptyDiv.style.display = 'block';
      listDiv.style.display = 'none';
      return;
    }
    
    // Create invite codes list
    let html = '<div style="space-y:0.75rem;">';
    
    inviteCodes.forEach(inviteCode => {
      const expiresAt = inviteCode.expiresAt ? new Date(inviteCode.expiresAt) : null;
      const isExpired = expiresAt && expiresAt < new Date();
      const isUnlimited = inviteCode.maxUses === 0;
      const remainingUses = isUnlimited ? '∞' : inviteCode.remainingUses || 0;
      
      html += `
        <div style="background:#2d3748; border:1px solid #4a5568; border-radius:12px; padding:1.25rem; margin-bottom:1rem;">
          <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom:1rem; gap:1rem;">
            <div style="flex:1; min-width:0;">
              <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.75rem; flex-wrap:wrap;">
                <code style="background:#1e2028; color:#68d391; padding:0.5rem 0.75rem; border-radius:6px; font-family:monospace; font-size:1rem; font-weight:600; border:1px solid #4a5568;">${inviteCode.code}</code>
                ${isExpired ? '<span style="background:#e53e3e; color:#fff; padding:0.25rem 0.75rem; border-radius:6px; font-size:0.875rem; font-weight:500;">EXPIRED</span>' : ''}
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; font-size:0.95rem; color:#a0aec0; line-height:1.5;">
                <div>
                  <span style="color:#e0e7ff; font-weight:500; display:block; margin-bottom:0.25rem;">Uses:</span> 
                  <span style="font-size:1rem;">${remainingUses}${isUnlimited ? '' : ` / ${inviteCode.maxUses}`}</span>
                </div>
                <div>
                  <span style="color:#e0e7ff; font-weight:500; display:block; margin-bottom:0.25rem;">Expires:</span> 
                  <span style="font-size:1rem;">${expiresAt ? expiresAt.toLocaleString() : 'Never'}</span>
                </div>
                <div>
                  <span style="color:#e0e7ff; font-weight:500; display:block; margin-bottom:0.25rem;">Created:</span> 
                  <span style="font-size:1rem;">${new Date(inviteCode.createdAt).toLocaleDateString()}</span>
                </div>
                <div>
                  <span style="color:#e0e7ff; font-weight:500; display:block; margin-bottom:0.25rem;">By:</span> 
                  <span style="font-size:1rem;">${inviteCode.createdByUser?.username || 'Unknown'}</span>
                </div>
              </div>
            </div>
            <div style="display:flex; gap:0.75rem; margin-left:1rem; flex-shrink:0;">
              <button onclick="copyInviteLink('${inviteCode.code}')" style="background:#4a5568; color:#fff; border:none; border-radius:8px; padding:0.75rem; cursor:pointer; font-size:1rem; min-width:44px; min-height:44px; display:flex; align-items:center; justify-content:center;" title="Copy Link">
                <i class="fa fa-copy"></i>
              </button>
              <button onclick="confirmDeleteInviteCode('${inviteCode._id}')" style="background:#e53e3e; color:#fff; border:none; border-radius:8px; padding:0.75rem; cursor:pointer; font-size:1rem; min-width:44px; min-height:44px; display:flex; align-items:center; justify-content:center;" title="Delete Code">
                <i class="fa fa-trash"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    });
    
    html += '</div>';
    
    // Add pagination if needed
    if (pagination.totalPages > 1) {
      html += createPaginationControls(pagination);
    }
    
    listDiv.innerHTML = html;
    loadingDiv.style.display = 'none';
    emptyDiv.style.display = 'none';
    listDiv.style.display = 'block';
  }

  // Create pagination controls
  function createPaginationControls(pagination) {
    let html = '<div style="display:flex; justify-content:center; align-items:center; gap:0.75rem; margin-top:1.5rem; padding-top:1rem; border-top:1px solid #4a5568; flex-wrap:wrap;">';
    
    // Previous button
    if (pagination.hasPrevPage) {
      html += `<button onclick="loadInviteCodes(${pagination.currentPage - 1})" style="background:#4a5568; color:#fff; border:none; border-radius:8px; padding:0.75rem 1rem; cursor:pointer; font-size:1rem; min-height:44px; display:flex; align-items:center; gap:0.5rem;">
        <i class="fa fa-chevron-left"></i> Previous
      </button>`;
    } else {
      html += `<button disabled style="background:#2d3748; color:#6b7280; border:none; border-radius:8px; padding:0.75rem 1rem; cursor:not-allowed; font-size:1rem; min-height:44px; display:flex; align-items:center; gap:0.5rem;">
        <i class="fa fa-chevron-left"></i> Previous
      </button>`;
    }
    
    // Page numbers
    const startPage = Math.max(1, pagination.currentPage - 2);
    const endPage = Math.min(pagination.totalPages, pagination.currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
      if (i === pagination.currentPage) {
        html += `<button style="background:#667eea; color:#fff; border:none; border-radius:8px; padding:0.75rem 1rem; font-size:1rem; font-weight:600; min-width:44px; min-height:44px; display:flex; align-items:center; justify-content:center;">${i}</button>`;
      } else {
        html += `<button onclick="loadInviteCodes(${i})" style="background:#4a5568; color:#fff; border:none; border-radius:8px; padding:0.75rem 1rem; cursor:pointer; font-size:1rem; min-width:44px; min-height:44px; display:flex; align-items:center; justify-content:center;">${i}</button>`;
      }
    }
    
    // Next button
    if (pagination.hasNextPage) {
      html += `<button onclick="loadInviteCodes(${pagination.currentPage + 1})" style="background:#4a5568; color:#fff; border:none; border-radius:8px; padding:0.75rem 1rem; cursor:pointer; font-size:1rem; min-height:44px; display:flex; align-items:center; gap:0.5rem;">
        Next <i class="fa fa-chevron-right"></i>
      </button>`;
    } else {
      html += `<button disabled style="background:#2d3748; color:#6b7280; border:none; border-radius:8px; padding:0.75rem 1rem; cursor:not-allowed; font-size:1rem; min-height:44px; display:flex; align-items:center; gap:0.5rem;">
        Next <i class="fa fa-chevron-right"></i>
      </button>`;
    }
    
    html += '</div>';
    return html;
  }
  
  // Copy invite link to clipboard (matches mobile app TinyURL pattern)
  window.copyInviteLink = function(code) {
    // Use the same TinyURL pattern as mobile app
    const link = `https://tinyurl.com/linescad/${code}`;
    const button = event.target.closest('button');
    
    // Try modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(() => {
        showCopyFeedback(button);
      }).catch(err => {
        console.error('Clipboard API failed:', err);
        fallbackCopyToClipboard(link, button);
      });
    } else {
      // Fallback for older browsers or non-secure contexts
      fallbackCopyToClipboard(link, button);
    }
  };
  
  // Delete invite code functions are defined in community-details-modals.ejs
  // confirmDeleteInviteCode(codeId) - shows confirmation modal
  // deleteInviteCode() - performs the DELETE API call
  // closeDeleteConfirmModal() - closes the modal

  // ========================================
  // CIVILIANS MANAGEMENT FUNCTIONS
  // ========================================

  // Global variables for civilians management
  let civiliansData = [];
  let filteredCivilians = [];
  let currentCiviliansPage = 1;
  let civiliansPagination = {
    currentPage: 1,
    limit: 10,
    totalCount: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  };
  let currentEditingCivilian = null;
  let pendingDeleteCivilianId = null;
  let pendingDeleteCivilianName = null;
  // Civilians ticked for a bulk delete. Kept across pages of the same list and
  // cleared when the list itself changes (a new search, or the modal closes).
  let selectedCivilianIds = new Set();
  // Ids waiting on the confirm dialog when it is a bulk delete; null for single.
  let pendingBulkDeleteCivilianIds = null;
  // The search on screen, so an action can re-run it instead of dropping it.
  let civiliansSearchQuery = '';
  // Matches the API's cap on one bulk request.
  const CIVILIAN_BULK_MAX = 100;

  // Open civilians modal
  window.openCiviliansModal = function() {
    document.getElementById('civiliansModal').style.display = 'flex';
    loadCivilians();
  };

  // Close civilians modal
  window.closeCiviliansModal = function() {
    document.getElementById('civiliansModal').style.display = 'none';
    selectedCivilianIds.clear();
    // Clear search
    const searchInput = document.getElementById('civiliansSearchInput');
    if (searchInput) {
      searchInput.value = '';
    }
    clearCiviliansSearch();
  };

  // Show no permission modal
  window.showNoCiviliansPermissionModal = function() {
    document.getElementById('noCiviliansPermissionModal').style.display = 'flex';
  };

  // Close no permission modal
  window.closeNoCiviliansPermissionModal = function() {
    document.getElementById('noCiviliansPermissionModal').style.display = 'none';
  };

  // Load civilians from API
  async function loadCivilians(page = 1, limit = 10) {
    try {
      // Show loading state
      showCiviliansLoading();
      
      const communityId = window?.communityId || (typeof COMMUNITY_ID !== 'undefined' ? COMMUNITY_ID : null) || (window.community && window.community._id) || null;
      
      if (!communityId) {
        throw new Error('Community ID not found');
      }

      const response = await fetch(`${API_URL}/api/v2/community/${communityId}/civilians?page=${page}&limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${window.dbUser?.token || ''}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      civiliansData = data.civilians || [];
      
      // Ensure pagination data is properly set
      const pagination = data.pagination || {};
      civiliansPagination = {
        currentPage: pagination.currentPage || page,
        limit: pagination.limit || limit,
        totalCount: pagination.totalCount || 0,
        totalPages: pagination.totalPages || 0,
        hasNext: pagination.hasNext !== undefined ? pagination.hasNext : (pagination.currentPage || page) < (pagination.totalPages || 0),
        hasPrev: pagination.hasPrev !== undefined ? pagination.hasPrev : (pagination.currentPage || page) > 1
      };
      currentCiviliansPage = page;

      // Update filtered civilians (initially same as all civilians)
      filteredCivilians = [...civiliansData];
      
      // Update UI
      updateCiviliansCount();
      displayCivilians();
      createCiviliansPaginationControls();
      
      // Show pagination when loading all civilians
      const paginationContainer = document.getElementById('civiliansPagination');
      if (paginationContainer) {
        paginationContainer.style.display = 'flex';
      }
      
      // Hide loading state
      hideCiviliansLoading();
      
    } catch (error) {
      console.error('Error loading civilians:', error);
      hideCiviliansLoading();
      showCustomToast(`Failed to load civilians: ${error.message}`, 'error');
    }
  }

  // Show loading state for civilians
  function showCiviliansLoading() {
    const civiliansList = document.getElementById('civiliansList');
    if (civiliansList) {
      // Create loading overlay
      const loadingDiv = document.createElement('div');
      loadingDiv.id = 'civiliansLoadingOverlay';
      loadingDiv.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 200px; color: #a0aec0;">
          <i class="fa fa-spinner fa-spin" style="font-size: 2rem; margin-bottom: 1rem;"></i>
          <div style="font-size: 1rem; font-weight: 500;">Loading civilians...</div>
        </div>
      `;
      loadingDiv.style.position = 'absolute';
      loadingDiv.style.top = '0';
      loadingDiv.style.left = '0';
      loadingDiv.style.right = '0';
      loadingDiv.style.bottom = '0';
      loadingDiv.style.background = 'rgba(30, 32, 44, 0.8)';
      loadingDiv.style.borderRadius = '12px';
      loadingDiv.style.zIndex = '10';
      
      civiliansList.style.position = 'relative';
      civiliansList.appendChild(loadingDiv);
    }
  }

  // Hide loading state for civilians
  function hideCiviliansLoading() {
    const loadingDiv = document.getElementById('civiliansLoadingOverlay');
    if (loadingDiv) {
      loadingDiv.remove();
    }
  }

  // Update civilians count display
  function updateCiviliansCount() {
    const countElement = document.getElementById('civiliansCount');
    const countTextElement = document.getElementById('civiliansCountText');
    
    const currentCount = filteredCivilians.length;
    const totalCount = civiliansPagination?.totalCount || civiliansData.length;
    
    if (countElement) {
      countElement.textContent = currentCount;
    }
    
    if (countTextElement) {
      if (currentCount === totalCount) {
        countTextElement.textContent = totalCount === 1 ? 'civilian' : 'civilians';
      } else {
        countTextElement.textContent = `of ${totalCount} civilians`;
      }
    }
  }

  // The badge for a civilian's approval status, or null for none. Only an
  // explicit rejection reads as Rejected: no_status and empty are civilians
  // nobody has sent for review, requested_review is waiting, and
  // requires_edits went back to the player.
  function civilianStatusBadge(status, approvalEnabled) {
    if (!approvalEnabled) return null;
    switch (status) {
      case 'approved':
        return { key: 'approved', label: 'Approved', color: '#10b981' };
      case 'pending':
      case 'requested_review':
        return { key: 'pending', label: 'Pending', color: '#f59e0b' };
      case 'requires_edits':
      case 'require_edits':
        return { key: 'requires_edits', label: 'Needs edits', color: '#d97706' };
      case 'rejected':
      case 'denied':
        return { key: 'rejected', label: 'Rejected', color: '#ef4444' };
      default:
        return { key: 'not_submitted', label: 'Not submitted', color: '#4b5563' };
    }
  }

  // Display civilians in the list
  function displayCivilians() {
    const civiliansList = document.getElementById('civiliansList');
    if (!civiliansList) return;

    if (filteredCivilians.length === 0) {
      civiliansList.innerHTML = `
        <div style="text-align:center; padding:3rem; color:#a0aec0;">
          <i class="fa fa-user-slash" style="font-size:3rem; margin-bottom:1rem; opacity:0.5;"></i>
          <p style="margin:0; font-size:1.125rem;">No civilians found</p>
          <p style="margin:0.5rem 0 0 0; font-size:0.875rem; opacity:0.7;">Try adjusting your search or check back later</p>
        </div>
      `;
      updateCiviliansBulkBar();
      return;
    }

    // Statuses only mean something when the community reviews civilians.
    // With approvals off, every civilian sits at no_status and none of them
    // should look rejected.
    const approvalEnabled = civiliansList.getAttribute('data-approval-enabled') === 'true';

    let html = '';
    filteredCivilians.forEach(civilian => {
      // Always access the nested civilian object
      const civ = civilian.civilian;
      
      const badge = civilianStatusBadge(civ.approvalStatus, approvalEnabled);

      // Use the name field directly since that's what the API provides
      const displayName = civ.name || 'Unknown Civilian';
      
      // Get initials for avatar from the name
      const nameParts = civ.name ? civ.name.split(' ') : [];
      const initials = nameParts.length >= 2 ? 
        `${nameParts[0].charAt(0).toUpperCase()}${nameParts[nameParts.length - 1].charAt(0).toUpperCase()}` :
        civ.name ? civ.name.charAt(0).toUpperCase() : '?';

      html += `
        <div class="civilian-item${selectedCivilianIds.has(civilian._id) ? ' is-selected' : ''}" data-civilian-id="${civilian._id}" style="background:#1e2028; border:1px solid #4a5568; border-radius:12px; padding:1.5rem; margin-bottom:1rem; transition:all 0.2s; hover:border-color:#10b981; cursor:pointer;" onclick="editCivilian('${civilian._id}')">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem;">
            <div style="display:flex; align-items:center; gap:1rem;">
              <label class="bulk-select-box" onclick="event.stopPropagation();">
                <input type="checkbox" class="civilian-select" data-civilian-id="${civilian._id}" ${selectedCivilianIds.has(civilian._id) ? 'checked' : ''} onchange="toggleCivilianSelection('${civilian._id}', this.checked)" aria-label="Select civilian">
              </label>
              <div style="width:48px; height:48px; border-radius:50%; overflow:hidden; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,#10b981 0%,#059669 100%);">
                ${civ.image ? 
                  `<img src="${civ.image}" alt="${displayName}" style="width:100%; height:100%; object-fit:cover;" />` :
                  `<div style="color:#fff; font-weight:600; font-size:1.125rem;">${initials}</div>`
                }
              </div>
              <div>
                <h4 style="color:#fff; margin:0; font-size:1.125rem; font-weight:600;">${displayName}</h4>
                ${civilian.user ? `<p style="color:#68d391; margin:0.25rem 0 0 0; font-size:0.75rem; font-weight:500;">@${civilian.user.username}</p>` : ''}
              </div>
            </div>
            <div style="text-align:right;">
              ${badge ? `<span style="background:${badge.color}; color:#fff; padding:0.25rem 0.75rem; border-radius:20px; font-size:0.75rem; font-weight:600; text-transform:uppercase;" data-civ-status="${badge.key}">
                ${badge.label}
              </span>` : ''}
            </div>
          </div>
          
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:1rem; margin-bottom:1rem;">
            <div>
              <span style="color:#a0aec0; font-size:0.75rem; text-transform:uppercase; font-weight:600;">Gender</span>
              <p style="color:#fff; margin:0.25rem 0 0 0; font-size:0.875rem;">${civ.gender || 'N/A'}</p>
            </div>
            <div>
              <span style="color:#a0aec0; font-size:0.75rem; text-transform:uppercase; font-weight:600;">Birthday</span>
              <p style="color:#fff; margin:0.25rem 0 0 0; font-size:0.875rem;">${civ.birthday ? new Date(civ.birthday).toLocaleDateString('en-US', { timeZone: 'UTC' }) : 'N/A'}</p>
            </div>
            <div>
              <span style="color:#a0aec0; font-size:0.75rem; text-transform:uppercase; font-weight:600;">Occupation</span>
              <p style="color:#fff; margin:0.25rem 0 0 0; font-size:0.875rem;">${civ.occupation || 'N/A'}</p>
            </div>
          </div>
          
          <div style="display:flex; align-items:center; justify-content:space-between; padding-top:1rem; border-top:1px solid #4a5568;">
            <div style="color:#a0aec0; font-size:0.75rem;">
              Created: ${civ.createdAt ? new Date(civ.createdAt).toLocaleDateString() : 'N/A'}
            </div>
            <div style="display:flex; gap:0.5rem;">
              <button onclick="event.stopPropagation(); editCivilian('${civilian._id}')" style="background:#3b82f6; color:#fff; border:none; border-radius:6px; padding:0.5rem 1rem; font-size:0.875rem; cursor:pointer; transition:opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
                <i class="fa fa-edit"></i> Edit
              </button>
              <button onclick="event.stopPropagation(); deleteCivilian('${civilian._id}', '${displayName}')" style="background:#ef4444; color:#fff; border:none; border-radius:6px; padding:0.5rem 1rem; font-size:0.875rem; cursor:pointer; transition:opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
                <i class="fa fa-trash"></i> Delete
              </button>
            </div>
          </div>
        </div>
      `;
    });

    civiliansList.innerHTML = html;
    updateCiviliansBulkBar();
  }

  // ---- Bulk delete ---------------------------------------------------------
  // Everyone who can open this modal can delete civilians (the card is gated on
  // the same permission), so every row gets a checkbox.
  window.toggleCivilianSelection = function(civilianId, checked) {
    if (checked) {
      if (selectedCivilianIds.size >= CIVILIAN_BULK_MAX) {
        showCustomToast(`You can delete up to ${CIVILIAN_BULK_MAX} characters at a time`, 'error');
        const box = document.querySelector(`.civilian-select[data-civilian-id="${civilianId}"]`);
        if (box) box.checked = false;
        return;
      }
      selectedCivilianIds.add(civilianId);
    } else {
      selectedCivilianIds.delete(civilianId);
    }
    const row = document.querySelector(`.civilian-item[data-civilian-id="${civilianId}"]`);
    if (row) row.classList.toggle('is-selected', checked);
    updateCiviliansBulkBar();
  };

  window.toggleSelectAllCiviliansOnPage = function(checked) {
    const ids = filteredCivilians.map(c => c._id);
    if (checked) {
      let capped = false;
      ids.forEach(function(id) {
        if (selectedCivilianIds.has(id)) return;
        if (selectedCivilianIds.size >= CIVILIAN_BULK_MAX) { capped = true; return; }
        selectedCivilianIds.add(id);
      });
      if (capped) showCustomToast(`You can delete up to ${CIVILIAN_BULK_MAX} characters at a time`, 'error');
    } else {
      ids.forEach(function(id) { selectedCivilianIds.delete(id); });
    }
    displayCivilians();
  };

  window.clearCivilianSelection = function() {
    selectedCivilianIds.clear();
    displayCivilians();
  };

  function updateCiviliansBulkBar() {
    const bar = document.getElementById('civiliansBulkBar');
    if (!bar) return;
    const pageIds = filteredCivilians.map(c => c._id);
    if (pageIds.length === 0 && selectedCivilianIds.size === 0) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    const selectedOnPage = pageIds.filter(id => selectedCivilianIds.has(id)).length;
    const all = document.getElementById('civiliansSelectAll');
    if (all) {
      all.checked = pageIds.length > 0 && selectedOnPage === pageIds.length;
      all.indeterminate = selectedOnPage > 0 && selectedOnPage < pageIds.length;
      all.disabled = pageIds.length === 0;
    }
    const n = selectedCivilianIds.size;
    const count = document.getElementById('civiliansSelectedCount');
    if (count) count.textContent = n > 0 ? `${n} selected` : 'Select all on page';
    const actions = document.getElementById('civiliansBulkActions');
    if (actions) actions.style.display = n > 0 ? 'flex' : 'none';
    const btn = document.getElementById('civiliansBulkDeleteBtn');
    if (btn) btn.textContent = `Delete ${n}`;
  }

  // Refetch the list the admin is looking at: the same search if one is on
  // screen, otherwise the same page; and put the scroll back where it was. If
  // the page emptied out, step back to the last page that still has anyone.
  async function reloadCiviliansView() {
    const list = document.getElementById('civiliansList');
    const modal = document.getElementById('civiliansModal');
    const panel = modal ? modal.firstElementChild : null;
    const listScroll = list ? list.scrollTop : 0;
    const panelScroll = panel ? panel.scrollTop : 0;

    if (civiliansSearchQuery) {
      await performCiviliansSearch(civiliansSearchQuery);
    } else {
      const page = currentCiviliansPage;
      await loadCivilians(page);
      if (civiliansData.length === 0 && page > 1) {
        const lastPage = Math.max(1, civiliansPagination.totalPages || 1);
        await loadCivilians(Math.min(page - 1, lastPage));
      }
    }

    if (list) list.scrollTop = listScroll;
    if (panel) panel.scrollTop = panelScroll;
  }

  window.confirmBulkDeleteCivilians = function() {
    const ids = Array.from(selectedCivilianIds);
    if (ids.length === 0) return;
    pendingBulkDeleteCivilianIds = ids;
    pendingDeleteCivilianId = null;
    pendingDeleteCivilianName = null;
    const noun = ids.length === 1 ? 'character' : 'characters';
    setDeleteCivilianConfirmCopy(
      'Delete characters',
      // The dialog's own red line already says it cannot be undone.
      `Delete <strong style="color:#fff;">${ids.length} ${noun}</strong>?`,
      `Delete ${ids.length}`
    );
    document.getElementById('deleteCivilianConfirmModal').style.display = 'flex';
  };

  // The delete confirm serves one civilian or many; this sets its words.
  function setDeleteCivilianConfirmCopy(title, messageHtml, confirmLabel) {
    const titleEl = document.getElementById('deleteCivilianTitle');
    const messageEl = document.getElementById('deleteCivilianMessage');
    const btn = document.getElementById('deleteCivilianConfirmBtn');
    if (titleEl) titleEl.textContent = title;
    if (messageEl) messageEl.innerHTML = messageHtml;
    if (btn) btn.textContent = confirmLabel;
  }

  function escapeCivilianHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  async function performBulkDeleteCivilians(ids) {
    const btn = document.getElementById('civiliansBulkDeleteBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Deleting...'; }
    try {
      const communityId = window?.communityId || (typeof COMMUNITY_ID !== 'undefined' ? COMMUNITY_ID : null) || (window.community && window.community._id) || null;
      if (!communityId) {
        throw new Error('Community ID not found');
      }
      // Through the website server, which vouches for who is asking. See
      // proxyCommunityBulkAction in app/routes.js.
      const response = await fetch(`/api/v1/community/${communityId}/civilians/bulk-delete`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ civilianIds: ids })
      });
      const data = await response.json().catch(function() { return {}; });
      if (!response.ok) {
        // The Go API answers {response: {message}}; the website's own routes use
        // a top-level message or error. Read both.
        throw new Error((data.response && data.response.message) || data.message || data.error || `HTTP ${response.status}`);
      }
      const results = Array.isArray(data.results) ? data.results : [];
      const deleted = new Set(results.filter(r => r.ok).map(r => r.id));
      const failed = results.filter(r => !r.ok);

      // Take the deleted rows off the screen now, then refresh in place.
      deleted.forEach(function(id) { selectedCivilianIds.delete(id); });
      civiliansData = civiliansData.filter(c => !deleted.has(c._id));
      filteredCivilians = filteredCivilians.filter(c => !deleted.has(c._id));
      civiliansPagination.totalCount = Math.max(0, (civiliansPagination.totalCount || 0) - deleted.size);
      updateCiviliansCount();
      displayCivilians();

      if (failed.length === 0) {
        showCustomToast(`Deleted ${deleted.size} ${deleted.size === 1 ? 'character' : 'characters'}`, 'info');
      } else if (deleted.size === 0) {
        showCustomToast(`Could not delete ${failed.length === 1 ? 'that character' : 'those characters'}: ${failed[0].error || 'unknown error'}`, 'error');
      } else {
        showCustomToast(`Deleted ${deleted.size}. ${failed.length} could not be deleted: ${failed[0].error || 'unknown error'}`, 'error');
      }
      await reloadCiviliansView();
    } catch (error) {
      console.error('Error bulk deleting civilians:', error);
      showCustomToast(`Failed to delete characters: ${error.message}`, 'error');
    } finally {
      if (btn) btn.disabled = false;
      updateCiviliansBulkBar();
    }
  }

  // Create pagination controls
  function createCiviliansPaginationControls() {
    const paginationContainer = document.getElementById('civiliansPagination');
    if (!paginationContainer) return;

    const { currentPage, totalPages, hasNext, hasPrev } = civiliansPagination;
    
    let html = '';
    
    // Previous button
    html += `
      <button onclick="loadCivilians(${currentPage - 1})" 
              ${!hasPrev ? 'disabled' : ''} 
              style="background:${hasPrev ? '#4a5568' : '#2d3748'}; color:#fff; border:none; border-radius:8px; padding:0.75rem 1rem; font-size:1rem; cursor:${hasPrev ? 'pointer' : 'not-allowed'}; opacity:${hasPrev ? '1' : '0.5'}; min-width:44px; min-height:44px;">
        <i class="fa fa-chevron-left"></i> Previous
      </button>
    `;
    
    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
      html += `
        <button onclick="loadCivilians(${i})" 
                style="background:${i === currentPage ? '#3b82f6' : '#4a5568'}; color:#fff; border:none; border-radius:8px; padding:0.75rem 1rem; font-size:1rem; cursor:pointer; min-width:44px; min-height:44px;">
          ${i}
        </button>
      `;
    }
    
    // Next button
    html += `
      <button onclick="loadCivilians(${currentPage + 1})" 
              ${!hasNext ? 'disabled' : ''} 
              style="background:${hasNext ? '#4a5568' : '#2d3748'}; color:#fff; border:none; border-radius:8px; padding:0.75rem 1rem; font-size:1rem; cursor:${hasNext ? 'pointer' : 'not-allowed'}; opacity:${hasNext ? '1' : '0.5'}; min-width:44px; min-height:44px;">
        Next <i class="fa fa-chevron-right"></i>
      </button>
    `;
    
    paginationContainer.innerHTML = html;
  }

  // Search civilians using the new API endpoint
  let searchTimeout;
  window.searchCivilians = function(query) {
    const clearBtn = document.getElementById('civiliansSearchClear');
    
    // Clear previous timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    if (query.trim() !== civiliansSearchQuery) {
      selectedCivilianIds.clear();
    }

    if (query.trim()) {
      clearBtn.style.display = 'block';
      
      // Debounce the search to avoid excessive API calls
      searchTimeout = setTimeout(async () => {
        await performCiviliansSearch(query);
      }, 300);
    } else {
      clearBtn.style.display = 'none';
      civiliansSearchQuery = '';
      // Reset to show all civilians
      loadCivilians(1);
    }
  };

  // Perform the actual search using the new API endpoint
  async function performCiviliansSearch(query) {
    civiliansSearchQuery = query.trim();
    try {
      // Show loading state
      showCiviliansLoading();
      
      const communityId = window?.communityId || (typeof COMMUNITY_ID !== 'undefined' ? COMMUNITY_ID : null) || (window.community && window.community._id) || null;
      
      if (!communityId) {
        throw new Error('Community ID not found');
      }

      const response = await fetch(`${API_URL}/api/v2/civilians/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${window.dbUser?.token || ''}`
        },
        body: JSON.stringify({
          query: query,
          communityId: communityId,
          page: 0, // Start from page 0 for search results
          limit: 50 // Show more results for search
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Update civilians data with search results
      civiliansData = data.civilians || [];
      filteredCivilians = [...civiliansData];
      
      // Update pagination info for search results
      civiliansPagination = {
        currentPage: data.pagination?.currentPage || 0,
        limit: data.pagination?.limit || 50,
        totalCount: data.pagination?.totalRecords || 0,
        totalPages: data.pagination?.totalPages || 1,
        hasNext: data.pagination?.hasNextPage || false,
        hasPrev: data.pagination?.hasPrevPage || false
      };
      
      updateCiviliansCount();
      displayCivilians();
      
      // Hide pagination for search results since we're showing all matching results
      const paginationContainer = document.getElementById('civiliansPagination');
      if (paginationContainer) {
        paginationContainer.style.display = 'none';
      }
      
    } catch (error) {
      console.error('Error searching civilians:', error);
      showCustomToast(`Failed to search civilians: ${error.message}`, 'error');
      
      // Reset to show all civilians on error
      civiliansSearchQuery = '';
      loadCivilians(1);
    }
  }

  // Clear search
  window.clearCiviliansSearch = function() {
    const searchInput = document.getElementById('civiliansSearchInput');
    const clearBtn = document.getElementById('civiliansSearchClear');
    
    if (searchInput) {
      searchInput.value = '';
    }
    if (clearBtn) {
      clearBtn.style.display = 'none';
    }
    
    // Clear any pending search timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    civiliansSearchQuery = '';
    selectedCivilianIds.clear();
    // Reset to show all civilians with pagination
    loadCivilians(1);
  };

  // Edit civilian
  window.editCivilian = function(civilianId) {
    const civilian = civiliansData.find(c => c._id === civilianId);
    if (!civilian) {
      showCustomToast('Civilian not found', 'error');
      return;
    }

    currentEditingCivilian = civilian;
    // Always access the nested civilian object
    const civ = civilian.civilian;

    // Wallet balance, and the adjust control for owners and administrators.
    if (typeof window.loadEditCivilianWallet === 'function') {
      window.loadEditCivilianWallet(civilianId);
    }

    // Populate form fields
    document.getElementById('editName').value = civ.name || '';
    document.getElementById('editBirthday').value = civ.birthday ? new Date(civ.birthday).toISOString().split('T')[0] : '';
    document.getElementById('editGender').value = civ.gender || '';
    document.getElementById('editHairColor').value = civ.hairColor || '';
    document.getElementById('editEyeColor').value = civ.eyeColor || '';
    document.getElementById('editAddress').value = civ.address || '';
    document.getElementById('editOccupation').value = civ.occupation || '';

    // Set photo
    if (civ.image) {
      document.getElementById('editCivDetailsPhoto').src = civ.image;
      document.getElementById('editCivDetailsPhoto').style.display = 'block';
      document.getElementById('editCivDetailsPhotoPlaceholder').style.display = 'none';
      document.getElementById('editCivDetailsRemovePhoto').style.display = 'inline-block';
    } else {
      document.getElementById('editCivDetailsPhoto').style.display = 'none';
      document.getElementById('editCivDetailsPhotoPlaceholder').style.display = 'flex';
      document.getElementById('editCivDetailsRemovePhoto').style.display = 'none';
    }

    // Handle checkboxes
    document.getElementById('editOrganDonor').checked = !!civ.organDonor;
    document.getElementById('editVeteran').checked = !!civ.veteran;
    document.getElementById('editOnParole').checked = !!civ.onParole;
    document.getElementById('editOnProbation').checked = !!civ.onProbation;

    // Handle height classification and values - match modern dashboard format
    const heightClassification = civ.heightClassification || 'Imperial';
    if (heightClassification === 'Imperial') {
      // Set imperial as active
      const imperialBtn = document.getElementById('editHeightImperial');
      const metricBtn = document.getElementById('editHeightMetric');
      imperialBtn.classList.add('active');
      imperialBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
      imperialBtn.style.color = '#fff';
      metricBtn.classList.remove('active');
      metricBtn.style.background = 'transparent';
      metricBtn.style.color = '#a0aec0';
      document.getElementById('editHeightImperialInputs').style.display = 'flex';
      document.getElementById('editHeightMetricInputs').style.display = 'none';
      
      // Convert height from inches to feet and inches
      const heightInches = parseInt(civ.height) || 0;
      const feet = Math.floor(heightInches / 12);
      const inches = heightInches % 12;
      document.getElementById('editHeightFoot').value = feet;
      document.getElementById('editHeightInches').value = inches;
    } else {
      // Set metric as active - single input for cm
      const imperialBtn = document.getElementById('editHeightImperial');
      const metricBtn = document.getElementById('editHeightMetric');
      metricBtn.classList.add('active');
      metricBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
      metricBtn.style.color = '#fff';
      imperialBtn.classList.remove('active');
      imperialBtn.style.background = 'transparent';
      imperialBtn.style.color = '#a0aec0';
      document.getElementById('editHeightImperialInputs').style.display = 'none';
      document.getElementById('editHeightMetricInputs').style.display = 'block';
      document.getElementById('editHeightCentimeters').value = civ.height || '';
    }

    // Handle weight classification and values - default to kg, match modern dashboard format
    const weightClassification = civ.weightClassification || 'kg';
    if (weightClassification === 'lbs') {
      // Set imperial as active
      const imperialBtn = document.getElementById('editWeightImperial');
      const metricBtn = document.getElementById('editWeightMetric');
      imperialBtn.classList.add('active');
      imperialBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
      imperialBtn.style.color = '#fff';
      metricBtn.classList.remove('active');
      metricBtn.style.background = 'transparent';
      metricBtn.style.color = '#a0aec0';
      document.getElementById('editWeightImperialInputs').style.display = 'block';
      document.getElementById('editWeightMetricInputs').style.display = 'none';
      document.getElementById('editWeightPounds').value = civ.weight || '';
    } else {
      // Set metric as active - default to kg
      const imperialBtn = document.getElementById('editWeightImperial');
      const metricBtn = document.getElementById('editWeightMetric');
      metricBtn.classList.add('active');
      metricBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
      metricBtn.style.color = '#fff';
      imperialBtn.classList.remove('active');
      imperialBtn.style.background = 'transparent';
      imperialBtn.style.color = '#a0aec0';
      document.getElementById('editWeightImperialInputs').style.display = 'none';
      document.getElementById('editWeightMetricInputs').style.display = 'block';
      document.getElementById('editWeightKilos').value = civ.weight || '';
    }

    // Show edit modal
    document.getElementById('editCivilianModal').style.display = 'flex';
    
    // Setup event listeners for the modal (in case they weren't set up yet)
    setupEditModalEventListeners();
  };

  // Close edit civilian modal
  window.closeEditCivilianModal = function() {
    document.getElementById('editCivilianModal').style.display = 'none';
    // Don't clear currentEditingCivilian here - it might be needed for deletion
  };

  // Save civilian changes
  // ── Wallet: view and adjust a civilian's balance ──────────────────────────
  //
  // The balance is read straight from the API, which is fine because a read
  // creates nothing. The adjustment goes through the website's own server route
  // instead, never the API directly: only that route can vouch for who is making
  // the change, because the website never holds an API token in the browser.
  let balanceAdjustDirection = 'add';
  let balanceAdjustConfirming = false;

  function walletEl(id) { return document.getElementById(id); }

  function clearBalanceAdjustError() {
    const err = walletEl('editWalletError');
    if (err) { err.style.display = 'none'; err.textContent = ''; }
    ['editWalletAmount', 'editWalletReason'].forEach(function(id) {
      const el = walletEl(id);
      if (el) el.style.borderColor = '#4a5568';
    });
  }

  function showBalanceAdjustError(message, fieldId) {
    const err = walletEl('editWalletError');
    if (err) { err.textContent = message; err.style.display = 'block'; }
    if (fieldId) {
      const el = walletEl(fieldId);
      if (el) { el.style.borderColor = '#f87171'; el.focus(); }
    }
  }

  function resetBalanceAdjustForm() {
    balanceAdjustConfirming = false;
    const amount = walletEl('editWalletAmount');
    const reason = walletEl('editWalletReason');
    const btn = walletEl('editWalletSubmit');
    if (amount) amount.value = '';
    if (reason) reason.value = '';
    if (btn) { btn.textContent = 'Apply'; btn.disabled = false; }
    clearBalanceAdjustError();
    window.setBalanceAdjustDirection('add');
  }

  window.setBalanceAdjustDirection = function(direction) {
    balanceAdjustDirection = direction === 'remove' ? 'remove' : 'add';
    balanceAdjustConfirming = false;
    const add = walletEl('editWalletAdd');
    const remove = walletEl('editWalletRemove');
    const btn = walletEl('editWalletSubmit');
    const on = function(el, color) { el.style.background = color; el.style.borderColor = color; el.style.color = '#fff'; };
    const off = function(el) { el.style.background = 'transparent'; el.style.borderColor = '#4a5568'; el.style.color = '#a0aec0'; };
    if (add && remove) {
      if (balanceAdjustDirection === 'add') { on(add, '#10b981'); off(remove); }
      else { on(remove, '#ef4444'); off(add); }
    }
    if (btn) {
      btn.textContent = 'Apply';
      btn.style.background = balanceAdjustDirection === 'remove' ? '#ef4444' : '#10b981';
    }
  };

  window.loadEditCivilianWallet = async function(civilianId) {
    const section = walletEl('editWalletSection');
    const adjust = walletEl('editWalletAdjust');
    const balanceEl = walletEl('editWalletBalance');
    if (!section || !balanceEl) return;

    section.style.display = 'block';
    if (adjust) adjust.style.display = window.CAN_ADJUST_BALANCES ? 'block' : 'none';
    resetBalanceAdjustForm();
    balanceEl.textContent = 'Loading...';

    try {
      const viewerId = (window.dbUser && window.dbUser._id) || window.userId || '';
      const res = await fetch(`${API_URL}/api/v2/economy/wallet/${civilianId}?userId=${encodeURIComponent(viewerId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      balanceEl.textContent = window.BalanceAdjust.formatCents(Number(data.balance) || 0);
    } catch (error) {
      console.error('Error loading wallet:', error);
      balanceEl.textContent = 'Unavailable';
    }
  };

  window.submitBalanceAdjust = async function() {
    const record = currentEditingCivilian;
    if (!record) return;
    const amountEl = walletEl('editWalletAmount');
    const reasonEl = walletEl('editWalletReason');
    const btn = walletEl('editWalletSubmit');
    clearBalanceAdjustError();

    const check = window.BalanceAdjust.validateAmount(amountEl.value);
    if (!check.ok) {
      balanceAdjustConfirming = false;
      btn.textContent = 'Apply';
      showBalanceAdjustError(check.message, 'editWalletAmount');
      return;
    }
    const cents = check.cents;
    const reason = reasonEl.value.trim();
    if (!reason) {
      balanceAdjustConfirming = false;
      btn.textContent = 'Apply';
      showBalanceAdjustError('Add a reason, so this change is traceable later.', 'editWalletReason');
      return;
    }

    const signed = window.BalanceAdjust.signed(cents, balanceAdjustDirection);
    const pretty = window.BalanceAdjust.formatCents(cents);
    const name = (record.civilian && record.civilian.name) || 'this civilian';

    // Two steps, so a stray click cannot move money. The button states exactly
    // what will happen before it happens.
    if (!balanceAdjustConfirming) {
      balanceAdjustConfirming = true;
      btn.textContent = balanceAdjustDirection === 'remove'
        ? `Confirm: remove ${pretty} from ${name}`
        : `Confirm: add ${pretty} to ${name}`;
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Applying...';
    try {
      const res = await fetch(`/api/v1/economy/civilian/${record._id}/adjust`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountCents: signed, reason: reason }),
      });
      const data = await res.json().catch(function() { return {}; });
      if (!res.ok) {
        // The Go API answers {response: {message}}; the website's own routes use
        // a top-level message or error. Read both, prose first.
        const message = (data.response && data.response.message) || data.message || data.error || `HTTP ${res.status}`;
        throw new Error(message);
      }
      const newBalance = Number(data.balance) || 0;
      walletEl('editWalletBalance').textContent = window.BalanceAdjust.formatCents(newBalance);
      if (record.civilian) record.civilian.balance = newBalance;
      showCustomToast(balanceAdjustDirection === 'remove' ? `Removed ${pretty} from ${name}` : `Added ${pretty} to ${name}`, 'success');
      resetBalanceAdjustForm();
    } catch (error) {
      console.error('Error adjusting balance:', error);
      balanceAdjustConfirming = false;
      btn.textContent = 'Apply';
      showBalanceAdjustError(error.message || 'Could not adjust the balance. Please try again.', null);
    } finally {
      btn.disabled = false;
    }
  };

  window.saveCivilian = async function() {
    if (!currentEditingCivilian) {
      showCustomToast('No civilian selected for editing', 'error');
      return;
    }

    try {
      // Calculate height based on classification - match modern dashboard format
      let height, heightClassification;
      if (document.getElementById('editHeightImperial').classList.contains('active')) {
        const feet = parseInt(document.getElementById('editHeightFoot').value) || 0;
        const inches = parseInt(document.getElementById('editHeightInches').value) || 0;
        height = (feet * 12 + inches).toString();
        heightClassification = 'Imperial';
      } else {
        height = document.getElementById('editHeightCentimeters').value;
        heightClassification = 'Metric';
      }

      // Calculate weight based on classification - match modern dashboard format
      let weight, weightClassification;
      if (document.getElementById('editWeightImperial').classList.contains('active')) {
        weight = document.getElementById('editWeightPounds').value;
        weightClassification = 'lbs';
      } else {
        weight = document.getElementById('editWeightKilos').value;
        weightClassification = 'kg';
      }

      // Handle photo - use uploaded URL if available, empty string if removed, otherwise keep existing
      let imageUrl = currentEditingCivilian.civilian.image; // Keep existing image by default
      
      if (window.currentEditPhotoUrl !== undefined) {
        imageUrl = window.currentEditPhotoUrl; // This will be the new URL or empty string for removal
      }

      // Match modern dashboard API format
      const formData = {
        name: document.getElementById('editName').value.trim(),
        birthday: document.getElementById('editBirthday').value,
        address: document.getElementById('editAddress').value.trim() || undefined,
        occupation: document.getElementById('editOccupation').value.trim() || undefined,
        gender: document.getElementById('editGender').value,
        height: height,
        heightClassification: heightClassification,
        weight: weight,
        weightClassification: weightClassification,
        eyeColor: document.getElementById('editEyeColor').value.trim() || undefined,
        hairColor: document.getElementById('editHairColor').value.trim() || undefined,
        organDonor: document.getElementById('editOrganDonor').checked,
        veteran: document.getElementById('editVeteran').checked,
        onParole: document.getElementById('editOnParole').checked,
        onProbation: document.getElementById('editOnProbation').checked,
        image: imageUrl
      };

      // Validate required fields
      if (!formData.name) {
        showCustomToast('Name is required', 'error');
        return;
      }
      
      if (!formData.birthday) {
        showCustomToast('Date of birth is required', 'error');
        return;
      }

      // Make API call to update civilian - match modern dashboard format
      const response = await fetch(`${API_URL}/api/v1/civilian/${currentEditingCivilian._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${window.dbUser?.token || ''}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const updatedCivilian = await response.json();
      
      // Clear the photo URL after successful save
      window.currentEditPhotoUrl = null;
      
      showCustomToast('Civilian updated successfully', 'info');
      closeEditCivilianModal();
      reloadCiviliansView();
      
    } catch (error) {
      console.error('Error saving civilian:', error);
      showCustomToast(`Failed to save civilian: ${error.message}`, 'error');
    }
  };

  // Delete civilian
  window.deleteCivilian = function(civilianId, civilianName) {
    pendingDeleteCivilianId = civilianId;
    pendingDeleteCivilianName = civilianName;
    pendingBulkDeleteCivilianIds = null;
    
    setDeleteCivilianConfirmCopy(
      'Delete Civilian',
      `Are you sure you want to delete civilian <strong style="color:#fff;">"${escapeCivilianHtml(civilianName)}"</strong>?`,
      'Delete'
    );
    document.getElementById('deleteCivilianConfirmModal').style.display = 'flex';
  };

  // Close delete confirmation modal
  window.closeDeleteCivilianConfirmModal = function() {
    document.getElementById('deleteCivilianConfirmModal').style.display = 'none';
    pendingDeleteCivilianId = null;
    pendingDeleteCivilianName = null;
    pendingBulkDeleteCivilianIds = null;
  };


  // Confirm delete civilian
  window.confirmDeleteCivilian = async function() {
    if (pendingBulkDeleteCivilianIds) {
      const ids = pendingBulkDeleteCivilianIds;
      closeDeleteCivilianConfirmModal();
      await performBulkDeleteCivilians(ids);
      return;
    }
    if (!pendingDeleteCivilianId) {
      showCustomToast('No civilian selected for deletion', 'error');
      return;
    }

    try {
      // Read at call time: this file loads before the page sets window.API_URL.
      const apiUrl = window.API_URL || API_URL;
      const deletedId = pendingDeleteCivilianId;
      const response = await fetch(`${apiUrl}/api/v1/civilian/${deletedId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${window.dbUser?.token || ''}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      showCustomToast(`Civilian "${pendingDeleteCivilianName}" deleted successfully`, 'info');
      closeDeleteCivilianConfirmModal();
      
      // Take the row off now, then refresh the same page or search in place.
      selectedCivilianIds.delete(deletedId);
      civiliansData = civiliansData.filter(c => c._id !== deletedId);
      filteredCivilians = filteredCivilians.filter(c => c._id !== deletedId);
      civiliansPagination.totalCount = Math.max(0, (civiliansPagination.totalCount || 0) - 1);
      updateCiviliansCount();
      displayCivilians();
      reloadCiviliansView();
      
    } catch (error) {
      console.error('Error deleting civilian:', error);
      showCustomToast(`Failed to delete civilian: ${error.message}`, 'error');
    }
  };

  // ==========================================
  // FORM DIRTY-TRACKING HELPER
  // ==========================================
  // Snapshots form field values and enables/disables the save button based on changes
  function setupFormDirtyTracking(fieldIds, saveButtonId) {
    const snapshot = {};
    fieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      snapshot[id] = el.type === 'checkbox' ? el.checked : el.value;
    });

    function checkDirty() {
      const changed = fieldIds.some(id => {
        const el = document.getElementById(id);
        if (!el) return false;
        const current = el.type === 'checkbox' ? el.checked : el.value;
        return current !== snapshot[id];
      });
      const btn = document.getElementById(saveButtonId);
      if (btn) {
        btn.disabled = !changed;
        btn.style.opacity = changed ? '1' : '0.5';
        btn.style.cursor = changed ? 'pointer' : 'not-allowed';
      }
    }

    // Attach listeners
    const handlers = [];
    fieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const event = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(event, checkDirty);
      handlers.push({ el, event, handler: checkDirty });
    });

    // Disable button initially
    checkDirty();

    // Return cleanup function
    return function cleanup() {
      handlers.forEach(({ el, event, handler }) => el.removeEventListener(event, handler));
    };
  }

  // ==========================================
  // VEHICLES MANAGEMENT
  // ==========================================
  let vehiclesData = [];
  let currentVehiclesPage = 1;
  let vehiclesTotalPages = 1;
  let vehiclesSearchTimeout = null;
  let currentEditVehicleId = null;
  let vehicleToDelete = null;
  let cleanupVehicleDirtyTracking = null;

  window.openVehiclesModal = function() {
    document.getElementById('vehiclesModal').style.display = 'flex';
    loadVehicles();
  };

  window.closeVehiclesModal = function() {
    document.getElementById('vehiclesModal').style.display = 'none';
    document.getElementById('vehiclesSearchInput').value = '';
    document.getElementById('vehiclesSearchClear').style.display = 'none';
  };

  async function loadVehicles(page = 1, limit = 10) {
    currentVehiclesPage = page;
    const communityId = window.communityId;
    const container = document.getElementById('vehiclesList');
    container.innerHTML = '<div style="padding:2rem; text-align:center; color:#a0aec0;"><i class="fa fa-spinner fa-spin" style="font-size:2rem; margin-bottom:1rem;"></i><p>Loading vehicles...</p></div>';

    try {
      const res = await fetch(`${API_URL}/api/v2/community/${communityId}/vehicles?page=${page}&limit=${limit}`);
      if (!res.ok) throw new Error('Failed to load vehicles');
      const data = await res.json();
      vehiclesData = data.vehicles || [];
      const pagination = data.pagination || {};
      vehiclesTotalPages = pagination.totalPages || 1;

      document.getElementById('vehiclesCount').textContent = pagination.totalCount || 0;
      document.getElementById('vehiclesCountText').textContent = (pagination.totalCount === 1) ? 'vehicle found' : 'vehicles found';

      displayVehicles();
      renderVehiclesPagination(pagination);
    } catch (err) {
      console.error('Error loading vehicles:', err);
      container.innerHTML = '<div style="padding:2rem; text-align:center; color:#e53e3e;">Failed to load vehicles</div>';
    }
  }

  function displayVehicles() {
    const container = document.getElementById('vehiclesList');
    if (!vehiclesData || vehiclesData.length === 0) {
      container.innerHTML = '<div style="padding:3rem; text-align:center;"><i class="fa fa-car" style="font-size:3rem; color:#4a5568; margin-bottom:1rem; display:block;"></i><div style="color:#6b7280; font-size:1.1rem; font-weight:500;">No vehicles found</div><div style="color:#4a5568; font-size:0.9rem; margin-top:0.25rem;">Try adjusting your search or check back later</div></div>';
      return;
    }

    container.innerHTML = vehiclesData.map(item => {
      const v = item.vehicle || {};
      const user = item.user || {};
      const displayName = [v.year, v.make, v.model].filter(Boolean).join(' ') || (v.plate ? `Plate: ${v.plate}` : v.type || 'Vehicle');
      const plate = v.plate || 'N/A';
      const username = user.username ? `@${user.username}` : '';
      const createdAt = v.createdAt ? new Date(v.createdAt).toLocaleDateString() : '';
      // Most vehicles still use the legacy encoding, where each flag has its
      // own polarity. See /static/js/vehicle-flags.js.
      const isStolen = window.VehicleFlags.stolen(v);
      const isImpounded = window.VehicleFlags.impounded(v);
      const validReg = window.VehicleFlags.registrationValid(v);
      const validIns = window.VehicleFlags.insuranceValid(v);

      return `
        <div style="background:#1e2028; border:1px solid #4a5568; border-radius:12px; padding:1.5rem; margin-bottom:1rem; transition:all 0.2s; cursor:pointer;" onclick="editVehicle('${item._id}')">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:1rem;">
            <div style="flex:1; min-width:200px;">
              <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.75rem;">
                <div style="width:40px; height:40px; border-radius:8px; background:linear-gradient(135deg, #3b82f6, #1d4ed8); display:flex; align-items:center; justify-content:center;">
                  <i class="fa fa-car" style="color:#fff; font-size:1rem;"></i>
                </div>
                <div>
                  <div style="color:#fff; font-weight:600; font-size:1rem;">${displayName}</div>
                  <div style="color:#a0aec0; font-size:0.8rem;">${username}</div>
                </div>
                ${isStolen ? '<span style="background:#e53e3e; color:#fff; padding:0.15rem 0.5rem; border-radius:4px; font-size:0.75rem; font-weight:600;">STOLEN</span>' : ''}
                ${isImpounded ? `<span style="background:#f59e0b; color:#1f2937; padding:0.15rem 0.5rem; border-radius:4px; font-size:0.75rem; font-weight:600;">${window.VehicleImpound.COPY.badge}</span>` : ''}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.5rem; margin-bottom:0.75rem;">
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>Plate:</strong> ${plate}</div>
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>Color:</strong> ${v.color || 'N/A'}</div>
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>VIN:</strong> ${v.vin || 'N/A'}</div>
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>Registration:</strong> ${validReg ? '<span style="color:#10b981;">Valid</span>' : '<span style="color:#ef4444;">Invalid</span>'}</div>
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>Insurance:</strong> ${validIns ? '<span style="color:#10b981;">Valid</span>' : '<span style="color:#ef4444;">Invalid</span>'}</div>
              </div>
              ${createdAt ? `<div style="color:#6b7280; font-size:0.75rem;">Created: ${createdAt}</div>` : ''}
            </div>
            <div style="display:flex; gap:0.5rem; align-items:flex-start;">
              <button onclick="event.stopPropagation(); editVehicle('${item._id}')" style="background:#3b82f6; color:#fff; border:none; border-radius:6px; padding:0.5rem 1rem; font-size:0.875rem; cursor:pointer;">
                <i class="fa fa-pencil"></i> Edit
              </button>
              <button onclick="event.stopPropagation(); deleteVehicle('${item._id}', '${plate.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}')" style="background:#ef4444; color:#fff; border:none; border-radius:6px; padding:0.5rem 1rem; font-size:0.875rem; cursor:pointer;">
                <i class="fa fa-trash"></i> Delete
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderVehiclesPagination(pagination) {
    const container = document.getElementById('vehiclesPagination');
    if (!pagination || pagination.totalPages <= 1) {
      container.innerHTML = '';
      return;
    }
    const currentPage = pagination.currentPage;
    const totalPages = pagination.totalPages;
    let html = '';
    html += `<button onclick="loadVehicles(${currentPage - 1})" style="background:${currentPage > 1 ? '#3b82f6' : '#4a5568'}; color:#fff; border:none; border-radius:6px; padding:0.5rem 0.75rem; cursor:${currentPage > 1 ? 'pointer' : 'not-allowed'}; font-size:0.875rem;" ${currentPage <= 1 ? 'disabled' : ''}>&laquo; Prev</button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
        html += `<button onclick="loadVehicles(${i})" style="background:${i === currentPage ? '#3b82f6' : '#2d3748'}; color:#fff; border:1px solid ${i === currentPage ? '#3b82f6' : '#4a5568'}; border-radius:6px; padding:0.5rem 0.75rem; cursor:pointer; font-size:0.875rem; min-width:2.5rem;">${i}</button>`;
      } else if (i === currentPage - 3 || i === currentPage + 3) {
        html += '<span style="color:#a0aec0; padding:0.5rem;">...</span>';
      }
    }
    html += `<button onclick="loadVehicles(${currentPage + 1})" style="background:${currentPage < totalPages ? '#3b82f6' : '#4a5568'}; color:#fff; border:none; border-radius:6px; padding:0.5rem 0.75rem; cursor:${currentPage < totalPages ? 'pointer' : 'not-allowed'}; font-size:0.875rem;" ${currentPage >= totalPages ? 'disabled' : ''}>Next &raquo;</button>`;
    container.innerHTML = html;
  }

  window.searchVehicles = function(query) {
    clearTimeout(vehiclesSearchTimeout);
    const clearBtn = document.getElementById('vehiclesSearchClear');
    clearBtn.style.display = query ? 'block' : 'none';

    if (!query.trim()) {
      loadVehicles(1);
      return;
    }

    vehiclesSearchTimeout = setTimeout(async () => {
      const communityId = window.communityId;
      const container = document.getElementById('vehiclesList');
      container.innerHTML = '<div style="padding:2rem; text-align:center; color:#a0aec0;"><i class="fa fa-spinner fa-spin"></i> Searching...</div>';

      try {
        const encoded = encodeURIComponent(query.trim());
        const res = await fetch(`${API_URL}/api/v1/vehicles/search?plate=${encoded}&vin=${encoded}&make=${encoded}&model=${encoded}&active_community_id=${communityId}&limit=50`);
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        vehiclesData = (data.vehicles || []).map(v => ({
          _id: v._id,
          vehicle: v.vehicle || v.Details || {},
          user: v.user || {},
          __v: v.__v
        }));
        document.getElementById('vehiclesCount').textContent = vehiclesData.length;
        document.getElementById('vehiclesCountText').textContent = vehiclesData.length === 1 ? 'vehicle found' : 'vehicles found';
        document.getElementById('vehiclesPagination').innerHTML = '';
        displayVehicles();
      } catch (err) {
        console.error('Vehicle search error:', err);
        container.innerHTML = '<div style="padding:2rem; text-align:center; color:#e53e3e;">Search failed</div>';
      }
    }, 300);
  };

  window.clearVehiclesSearch = function() {
    document.getElementById('vehiclesSearchInput').value = '';
    document.getElementById('vehiclesSearchClear').style.display = 'none';
    loadVehicles(1);
  };

  window.editVehicle = async function(vehicleId) {
    currentEditVehicleId = vehicleId;
    try {
      const res = await fetch(`${API_URL}/api/v1/vehicle/${vehicleId}`);
      if (!res.ok) throw new Error('Failed to fetch vehicle');
      const data = await res.json();
      const v = data.vehicle || data.Details || {};

      document.getElementById('editVehiclePlate').value = v.plate || '';
      document.getElementById('editVehiclePlateState').value = v.licensePlateState || '';
      document.getElementById('editVehicleVin').value = v.vin || '';
      document.getElementById('editVehicleType').value = v.type || '';
      document.getElementById('editVehicleMake').value = v.make || '';
      document.getElementById('editVehicleModel').value = v.model || '';
      document.getElementById('editVehicleYear').value = v.year || '';
      document.getElementById('editVehicleColor').value = v.color || '';
      document.getElementById('editVehicleValidRegistration').checked = window.VehicleFlags.registrationValid(v);
      document.getElementById('editVehicleValidInsurance').checked = window.VehicleFlags.insuranceValid(v);
      document.getElementById('editVehicleIsStolen').checked = window.VehicleFlags.stolen(v);

      document.getElementById('editVehicleModal').style.display = 'flex';

      // Setup dirty tracking — disable Save until a field changes
      if (cleanupVehicleDirtyTracking) cleanupVehicleDirtyTracking();
      cleanupVehicleDirtyTracking = setupFormDirtyTracking([
        'editVehiclePlate', 'editVehiclePlateState', 'editVehicleVin', 'editVehicleType',
        'editVehicleMake', 'editVehicleModel', 'editVehicleYear', 'editVehicleColor',
        'editVehicleValidRegistration', 'editVehicleValidInsurance', 'editVehicleIsStolen'
      ], 'saveVehicleBtn');
    } catch (err) {
      console.error('Error fetching vehicle:', err);
      showCustomToast('Failed to load vehicle details', 'error');
    }
  };

  window.closeEditVehicleModal = function() {
    document.getElementById('editVehicleModal').style.display = 'none';
    currentEditVehicleId = null;
    if (cleanupVehicleDirtyTracking) { cleanupVehicleDirtyTracking(); cleanupVehicleDirtyTracking = null; }
  };

  window.saveVehicle = async function() {
    if (!currentEditVehicleId) return;

    // Validate required fields
    const plate = document.getElementById('editVehiclePlate').value.trim();
    const vin = document.getElementById('editVehicleVin').value.trim();
    const type = document.getElementById('editVehicleType').value.trim();
    if (!plate) {
      showCustomToast('Plate is required', 'error');
      document.getElementById('editVehiclePlate').focus();
      return;
    }
    if (!vin) {
      showCustomToast('VIN is required', 'error');
      document.getElementById('editVehicleVin').focus();
      return;
    }
    if (!type) {
      showCustomToast('Type is required', 'error');
      document.getElementById('editVehicleType').focus();
      return;
    }

    const btn = document.getElementById('saveVehicleBtn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      const payload = {
        plate: document.getElementById('editVehiclePlate').value.trim(),
        licensePlateState: document.getElementById('editVehiclePlateState').value.trim(),
        vin: document.getElementById('editVehicleVin').value.trim(),
        type: document.getElementById('editVehicleType').value.trim(),
        make: document.getElementById('editVehicleMake').value.trim(),
        model: document.getElementById('editVehicleModel').value.trim(),
        year: document.getElementById('editVehicleYear').value.trim(),
        color: document.getElementById('editVehicleColor').value.trim(),
        validRegistration: document.getElementById('editVehicleValidRegistration').checked ? 'true' : 'false',
        validInsurance: document.getElementById('editVehicleValidInsurance').checked ? 'true' : 'false',
        isStolen: document.getElementById('editVehicleIsStolen').checked ? 'true' : 'false'
      };

      const res = await fetch(`${API_URL}/api/v1/vehicle/${currentEditVehicleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to update vehicle');

      closeEditVehicleModal();
      showCustomToast('Vehicle updated successfully');
      loadVehicles(currentVehiclesPage);
    } catch (err) {
      console.error('Error saving vehicle:', err);
      showCustomToast('Failed to update vehicle', 'error');
    } finally {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.style.cursor = 'pointer';
      btn.textContent = 'Save Changes';
    }
  };

  window.deleteVehicle = function(vehicleId, plate) {
    vehicleToDelete = vehicleId;
    document.getElementById('deleteVehicleName').textContent = plate;
    document.getElementById('deleteVehicleConfirmModal').style.display = 'flex';
  };

  window.closeDeleteVehicleConfirmModal = function() {
    document.getElementById('deleteVehicleConfirmModal').style.display = 'none';
    vehicleToDelete = null;
  };

  window.confirmDeleteVehicle = async function() {
    if (!vehicleToDelete) return;
    try {
      const res = await fetch(`${API_URL}/api/v1/vehicle/${vehicleToDelete}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete vehicle');
      closeDeleteVehicleConfirmModal();
      showCustomToast('Vehicle deleted successfully');
      loadVehicles(currentVehiclesPage);
    } catch (err) {
      console.error('Error deleting vehicle:', err);
      showCustomToast(`Failed to delete vehicle: ${err.message}`, 'error');
    }
  };


  // ==========================================
  // FIREARMS MANAGEMENT
  // ==========================================
  let firearmsData = [];
  let currentFirearmsPage = 1;
  let firearmsTotalPages = 1;
  let firearmsSearchTimeout = null;
  let currentEditFirearmId = null;
  let firearmToDelete = null;
  let cleanupFirearmDirtyTracking = null;

  window.openFirearmsModal = function() {
    document.getElementById('firearmsModal').style.display = 'flex';
    loadFirearms();
  };

  window.closeFirearmsModal = function() {
    document.getElementById('firearmsModal').style.display = 'none';
    document.getElementById('firearmsSearchInput').value = '';
    document.getElementById('firearmsSearchClear').style.display = 'none';
  };

  async function loadFirearms(page = 1, limit = 10) {
    currentFirearmsPage = page;
    const communityId = window.communityId;
    const container = document.getElementById('firearmsList');
    container.innerHTML = '<div style="padding:2rem; text-align:center; color:#a0aec0;"><i class="fa fa-spinner fa-spin" style="font-size:2rem; margin-bottom:1rem;"></i><p>Loading firearms...</p></div>';

    try {
      const res = await fetch(`${API_URL}/api/v2/community/${communityId}/firearms?page=${page}&limit=${limit}`);
      if (!res.ok) throw new Error('Failed to load firearms');
      const data = await res.json();
      firearmsData = data.firearms || [];
      const pagination = data.pagination || {};
      firearmsTotalPages = pagination.totalPages || 1;

      document.getElementById('firearmsCount').textContent = pagination.totalCount || 0;
      document.getElementById('firearmsCountText').textContent = (pagination.totalCount === 1) ? 'firearm found' : 'firearms found';

      displayFirearms();
      renderFirearmsPagination(pagination);
    } catch (err) {
      console.error('Error loading firearms:', err);
      container.innerHTML = '<div style="padding:2rem; text-align:center; color:#e53e3e;">Failed to load firearms</div>';
    }
  }

  function displayFirearms() {
    const container = document.getElementById('firearmsList');
    if (!firearmsData || firearmsData.length === 0) {
      container.innerHTML = '<div style="padding:3rem; text-align:center;"><i class="fa fa-crosshairs" style="font-size:3rem; color:#4a5568; margin-bottom:1rem; display:block;"></i><div style="color:#6b7280; font-size:1.1rem; font-weight:500;">No firearms found</div><div style="color:#4a5568; font-size:0.9rem; margin-top:0.25rem;">Try adjusting your search or check back later</div></div>';
      return;
    }

    container.innerHTML = firearmsData.map(item => {
      const f = item.firearm || {};
      const user = item.user || {};
      const displayName = f.name || 'Unknown Firearm';
      const username = user.username ? `@${user.username}` : '';
      const createdAt = f.createdAt ? new Date(f.createdAt).toLocaleDateString() : '';
      const isStolen = f.isStolen === 'true' || f.isStolen === true;

      return `
        <div style="background:#1e2028; border:1px solid #4a5568; border-radius:12px; padding:1.5rem; margin-bottom:1rem; transition:all 0.2s; cursor:pointer;" onclick="editFirearm('${item._id}')">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:1rem;">
            <div style="flex:1; min-width:200px;">
              <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.75rem;">
                <div style="width:40px; height:40px; border-radius:8px; background:linear-gradient(135deg, #ef4444, #b91c1c); display:flex; align-items:center; justify-content:center;">
                  <i class="fa fa-crosshairs" style="color:#fff; font-size:1rem;"></i>
                </div>
                <div>
                  <div style="color:#fff; font-weight:600; font-size:1rem;">${displayName}</div>
                  <div style="color:#a0aec0; font-size:0.8rem;">${username}</div>
                </div>
                ${isStolen ? '<span style="background:#e53e3e; color:#fff; padding:0.15rem 0.5rem; border-radius:4px; font-size:0.75rem; font-weight:600;">STOLEN</span>' : ''}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.5rem; margin-bottom:0.75rem;">
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>Type:</strong> ${f.weaponType || 'N/A'}</div>
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>Caliber:</strong> ${f.caliber || 'N/A'}</div>
                <div style="color:#a0aec0; font-size:0.8rem;"><strong>Serial:</strong> ${f.serialNumber || 'N/A'}</div>
              </div>
              ${createdAt ? `<div style="color:#6b7280; font-size:0.75rem;">Created: ${createdAt}</div>` : ''}
            </div>
            <div style="display:flex; gap:0.5rem; align-items:flex-start;">
              <button onclick="event.stopPropagation(); editFirearm('${item._id}')" style="background:#3b82f6; color:#fff; border:none; border-radius:6px; padding:0.5rem 1rem; font-size:0.875rem; cursor:pointer;">
                <i class="fa fa-pencil"></i> Edit
              </button>
              <button onclick="event.stopPropagation(); deleteFirearm('${item._id}', '${displayName.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}')" style="background:#ef4444; color:#fff; border:none; border-radius:6px; padding:0.5rem 1rem; font-size:0.875rem; cursor:pointer;">
                <i class="fa fa-trash"></i> Delete
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderFirearmsPagination(pagination) {
    const container = document.getElementById('firearmsPagination');
    if (!pagination || pagination.totalPages <= 1) {
      container.innerHTML = '';
      return;
    }
    const currentPage = pagination.currentPage;
    const totalPages = pagination.totalPages;
    let html = '';
    html += `<button onclick="loadFirearms(${currentPage - 1})" style="background:${currentPage > 1 ? '#ef4444' : '#4a5568'}; color:#fff; border:none; border-radius:6px; padding:0.5rem 0.75rem; cursor:${currentPage > 1 ? 'pointer' : 'not-allowed'}; font-size:0.875rem;" ${currentPage <= 1 ? 'disabled' : ''}>&laquo; Prev</button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
        html += `<button onclick="loadFirearms(${i})" style="background:${i === currentPage ? '#ef4444' : '#2d3748'}; color:#fff; border:1px solid ${i === currentPage ? '#ef4444' : '#4a5568'}; border-radius:6px; padding:0.5rem 0.75rem; cursor:pointer; font-size:0.875rem; min-width:2.5rem;">${i}</button>`;
      } else if (i === currentPage - 3 || i === currentPage + 3) {
        html += '<span style="color:#a0aec0; padding:0.5rem;">...</span>';
      }
    }
    html += `<button onclick="loadFirearms(${currentPage + 1})" style="background:${currentPage < totalPages ? '#ef4444' : '#4a5568'}; color:#fff; border:none; border-radius:6px; padding:0.5rem 0.75rem; cursor:${currentPage < totalPages ? 'pointer' : 'not-allowed'}; font-size:0.875rem;" ${currentPage >= totalPages ? 'disabled' : ''}>Next &raquo;</button>`;
    container.innerHTML = html;
  }

  window.searchFirearms = function(query) {
    clearTimeout(firearmsSearchTimeout);
    const clearBtn = document.getElementById('firearmsSearchClear');
    clearBtn.style.display = query ? 'block' : 'none';

    if (!query.trim()) {
      loadFirearms(1);
      return;
    }

    firearmsSearchTimeout = setTimeout(async () => {
      const communityId = window.communityId;
      const container = document.getElementById('firearmsList');
      container.innerHTML = '<div style="padding:2rem; text-align:center; color:#a0aec0;"><i class="fa fa-spinner fa-spin"></i> Searching...</div>';

      try {
        const encoded = encodeURIComponent(query.trim());
        const res = await fetch(`${API_URL}/api/v1/firearms/search?name=${encoded}&serialNumber=${encoded}&weaponType=${encoded}&communityId=${communityId}&limit=50`);
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        firearmsData = (data.firearms || []).map(f => ({
          _id: f._id,
          firearm: f.firearm || f.Details || {},
          user: f.user || {},
          __v: f.__v
        }));
        document.getElementById('firearmsCount').textContent = firearmsData.length;
        document.getElementById('firearmsCountText').textContent = firearmsData.length === 1 ? 'firearm found' : 'firearms found';
        document.getElementById('firearmsPagination').innerHTML = '';
        displayFirearms();
      } catch (err) {
        console.error('Firearm search error:', err);
        container.innerHTML = '<div style="padding:2rem; text-align:center; color:#e53e3e;">Search failed</div>';
      }
    }, 300);
  };

  window.clearFirearmsSearch = function() {
    document.getElementById('firearmsSearchInput').value = '';
    document.getElementById('firearmsSearchClear').style.display = 'none';
    loadFirearms(1);
  };

  window.editFirearm = async function(firearmId) {
    currentEditFirearmId = firearmId;
    try {
      const res = await fetch(`${API_URL}/api/v1/firearm/${firearmId}`);
      if (!res.ok) throw new Error('Failed to fetch firearm');
      const data = await res.json();
      const f = data.firearm || data.Details || {};

      document.getElementById('editFirearmName').value = f.name || '';
      document.getElementById('editFirearmWeaponType').value = f.weaponType || '';
      document.getElementById('editFirearmCaliber').value = f.caliber || '';
      document.getElementById('editFirearmSerialNumber').value = f.serialNumber || '';
      document.getElementById('editFirearmIsStolen').checked = f.isStolen === 'true' || f.isStolen === true;

      document.getElementById('editFirearmModal').style.display = 'flex';

      // Setup dirty tracking — disable Save until a field changes
      if (cleanupFirearmDirtyTracking) cleanupFirearmDirtyTracking();
      cleanupFirearmDirtyTracking = setupFormDirtyTracking([
        'editFirearmName', 'editFirearmWeaponType', 'editFirearmCaliber',
        'editFirearmSerialNumber', 'editFirearmIsStolen'
      ], 'saveFirearmBtn');
    } catch (err) {
      console.error('Error fetching firearm:', err);
      showCustomToast('Failed to load firearm details', 'error');
    }
  };

  window.closeEditFirearmModal = function() {
    document.getElementById('editFirearmModal').style.display = 'none';
    currentEditFirearmId = null;
    if (cleanupFirearmDirtyTracking) { cleanupFirearmDirtyTracking(); cleanupFirearmDirtyTracking = null; }
  };

  window.saveFirearm = async function() {
    if (!currentEditFirearmId) return;

    // Validate required fields
    const name = document.getElementById('editFirearmName').value.trim();
    if (!name) {
      showCustomToast('Name is required', 'error');
      document.getElementById('editFirearmName').focus();
      return;
    }
    const serialNumber = document.getElementById('editFirearmSerialNumber').value.trim();
    if (!serialNumber) {
      showCustomToast('Serial Number is required', 'error');
      document.getElementById('editFirearmSerialNumber').focus();
      return;
    }
    const weaponType = document.getElementById('editFirearmWeaponType').value.trim();
    if (!weaponType) {
      showCustomToast('Weapon Type is required', 'error');
      document.getElementById('editFirearmWeaponType').focus();
      return;
    }

    const btn = document.getElementById('saveFirearmBtn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      const payload = {
        name: document.getElementById('editFirearmName').value.trim(),
        weaponType: document.getElementById('editFirearmWeaponType').value.trim(),
        caliber: document.getElementById('editFirearmCaliber').value.trim(),
        serialNumber: document.getElementById('editFirearmSerialNumber').value.trim(),
        isStolen: document.getElementById('editFirearmIsStolen').checked ? 'true' : 'false'
      };

      const res = await fetch(`${API_URL}/api/v1/firearm/${currentEditFirearmId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to update firearm');

      closeEditFirearmModal();
      showCustomToast('Firearm updated successfully');
      loadFirearms(currentFirearmsPage);
    } catch (err) {
      console.error('Error saving firearm:', err);
      showCustomToast('Failed to update firearm', 'error');
    } finally {
      btn.disabled = false;
      btn.style.opacity = '1';
      btn.style.cursor = 'pointer';
      btn.textContent = 'Save Changes';
    }
  };

  window.deleteFirearm = function(firearmId, name) {
    firearmToDelete = firearmId;
    document.getElementById('deleteFirearmName').textContent = name;
    document.getElementById('deleteFirearmConfirmModal').style.display = 'flex';
  };

  window.closeDeleteFirearmConfirmModal = function() {
    document.getElementById('deleteFirearmConfirmModal').style.display = 'none';
    firearmToDelete = null;
  };

  window.confirmDeleteFirearm = async function() {
    if (!firearmToDelete) return;
    try {
      const res = await fetch(`${API_URL}/api/v1/firearm/${firearmToDelete}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete firearm');
      closeDeleteFirearmConfirmModal();
      showCustomToast('Firearm deleted successfully');
      loadFirearms(currentFirearmsPage);
    } catch (err) {
      console.error('Error deleting firearm:', err);
      showCustomToast(`Failed to delete firearm: ${err.message}`, 'error');
    }
  };


  // Toggle height classification inputs - match modern dashboard behavior
  window.toggleHeightInputs = function(button) {
    // Wait a bit to ensure modal is fully loaded
    setTimeout(() => {
      const imperialBtn = document.getElementById('editHeightImperial');
      const metricBtn = document.getElementById('editHeightMetric');
      const imperialInputs = document.getElementById('editHeightImperialInputs');
      const metricInputs = document.getElementById('editHeightMetricInputs');
      
      if (!imperialBtn || !metricBtn || !imperialInputs || !metricInputs) {
        console.error('Height toggle elements not found');
        return;
      }
      
      if (button === imperialBtn || button.id === 'editHeightImperial') {
        // Set imperial as active
        imperialBtn.classList.add('active');
        imperialBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
        imperialBtn.style.color = '#fff';
        metricBtn.classList.remove('active');
        metricBtn.style.background = 'transparent';
        metricBtn.style.color = '#a0aec0';
        imperialInputs.style.display = 'flex';
        metricInputs.style.display = 'none';
      } else {
        // Set metric as active - single input for cm
        metricBtn.classList.add('active');
        metricBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
        metricBtn.style.color = '#fff';
        imperialBtn.classList.remove('active');
        imperialBtn.style.background = 'transparent';
        imperialBtn.style.color = '#a0aec0';
        imperialInputs.style.display = 'none';
        metricInputs.style.display = 'block';
      }
    }, 10);
  };

  // Toggle weight classification inputs - default to kg, match modern dashboard behavior
  window.toggleWeightInputs = function(button) {
    // Wait a bit to ensure modal is fully loaded
    setTimeout(() => {
      const imperialBtn = document.getElementById('editWeightImperial');
      const metricBtn = document.getElementById('editWeightMetric');
      const imperialInputs = document.getElementById('editWeightImperialInputs');
      const metricInputs = document.getElementById('editWeightMetricInputs');
      
      if (!imperialBtn || !metricBtn || !imperialInputs || !metricInputs) {
        console.error('Weight toggle elements not found');
        return;
      }
      
      if (button === imperialBtn || button.id === 'editWeightImperial') {
        // Set imperial as active
        imperialBtn.classList.add('active');
        imperialBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
        imperialBtn.style.color = '#fff';
        metricBtn.classList.remove('active');
        metricBtn.style.background = 'transparent';
        metricBtn.style.color = '#a0aec0';
        imperialInputs.style.display = 'block';
        metricInputs.style.display = 'none';
      } else {
        // Set metric as active - default to kg
        metricBtn.classList.add('active');
        metricBtn.style.background = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)';
        metricBtn.style.color = '#fff';
        imperialBtn.classList.remove('active');
        imperialBtn.style.background = 'transparent';
        imperialBtn.style.color = '#a0aec0';
        imperialInputs.style.display = 'none';
        metricInputs.style.display = 'block';
      }
    }, 10);
  };

  // Setup event listeners for edit modal toggles
  function setupEditModalEventListeners() {
    // Height toggles
    const heightImperialBtn = document.getElementById('editHeightImperial');
    const heightMetricBtn = document.getElementById('editHeightMetric');
    
    if (heightImperialBtn) {
      heightImperialBtn.addEventListener('click', function() {
        toggleHeightInputs(this);
      });
    }
    
    if (heightMetricBtn) {
      heightMetricBtn.addEventListener('click', function() {
        toggleHeightInputs(this);
      });
    }
    
    // Weight toggles
    const weightImperialBtn = document.getElementById('editWeightImperial');
    const weightMetricBtn = document.getElementById('editWeightMetric');
    
    if (weightImperialBtn) {
      weightImperialBtn.addEventListener('click', function() {
        toggleWeightInputs(this);
      });
    }
    
    if (weightMetricBtn) {
      weightMetricBtn.addEventListener('click', function() {
        toggleWeightInputs(this);
      });
    }
  }

  // Photo upload handlers for edit modal
  window.handleEditCivilianPhotoUpload = function(event) {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        showCustomToast('Please select a valid image file', 'error');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showCustomToast('Image size must be less than 5MB', 'error');
        return;
      }
      
      // Show loading state
      showPhotoUploadLoading();
      
      // Upload immediately using the cloudinary helper
      uploadPhotoToCloudinary(file);
    }
  };

  // Show loading state for photo upload
  function showPhotoUploadLoading() {
    const photoContainer = document.querySelector('#editCivDetailsPhoto').parentElement;
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'photoUploadLoading';
    loadingDiv.innerHTML = `
      <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; color: #fff; background: rgba(0,0,0,0.8); padding: 1rem; border-radius: 8px;">
        <i class="fa fa-spinner fa-spin" style="font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
        <div>Uploading photo...</div>
      </div>
    `;
    loadingDiv.style.position = 'absolute';
    loadingDiv.style.top = '0';
    loadingDiv.style.left = '0';
    loadingDiv.style.right = '0';
    loadingDiv.style.bottom = '0';
    loadingDiv.style.borderRadius = '50%';
    loadingDiv.style.background = 'rgba(0,0,0,0.7)';
    loadingDiv.style.display = 'flex';
    loadingDiv.style.alignItems = 'center';
    loadingDiv.style.justifyContent = 'center';
    photoContainer.style.position = 'relative';
    photoContainer.appendChild(loadingDiv);
  }

  // Hide loading state
  function hidePhotoUploadLoading() {
    const loadingDiv = document.getElementById('photoUploadLoading');
    if (loadingDiv) {
      loadingDiv.remove();
    }
  }

  // Show success message
  function showPhotoUploadSuccess() {
    const photoContainer = document.querySelector('#editCivDetailsPhoto').parentElement;
    const successDiv = document.createElement('div');
    successDiv.id = 'photoUploadSuccess';
    successDiv.innerHTML = `
      <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; color: #fff; background: rgba(34, 197, 94, 0.9); padding: 0.5rem 1rem; border-radius: 8px; font-size: 0.875rem;">
        <i class="fa fa-check" style="margin-right: 0.5rem;"></i>
        Photo uploaded!
      </div>
    `;
    successDiv.style.position = 'absolute';
    successDiv.style.top = '0';
    successDiv.style.left = '0';
    successDiv.style.right = '0';
    successDiv.style.bottom = '0';
    successDiv.style.borderRadius = '50%';
    successDiv.style.display = 'flex';
    successDiv.style.alignItems = 'center';
    successDiv.style.justifyContent = 'center';
    photoContainer.style.position = 'relative';
    photoContainer.appendChild(successDiv);
    
    // Remove success message after 2 seconds
    setTimeout(() => {
      if (successDiv.parentElement) {
        successDiv.remove();
      }
    }, 2000);
  }

  // Upload photo using cloudinary helper
  async function uploadPhotoToCloudinary(file) {
    try {
      // Use the existing cloudinary upload helper
      const imageUrl = await window.uploadToCloudinary(file, 'civilians');
      
      // Store the URL for saving
      window.currentEditPhotoUrl = imageUrl;
      
      // Update the display
      document.getElementById('editCivDetailsPhoto').src = imageUrl;
      document.getElementById('editCivDetailsPhoto').style.display = 'block';
      document.getElementById('editCivDetailsPhotoPlaceholder').style.display = 'none';
      document.getElementById('editCivDetailsRemovePhoto').style.display = 'inline-block';
      
      // Hide loading and show success
      hidePhotoUploadLoading();
      showPhotoUploadSuccess();
      
    } catch (error) {
      console.error('Photo upload error:', error);
      hidePhotoUploadLoading();
      showCustomToast('Photo upload failed: ' + error.message, 'error');
    }
  }

  window.removeEditCivilianPhoto = function() {
    // Set image to empty string for removal
    window.currentEditPhotoUrl = '';
    
    // Reset the display
    document.getElementById('editCivDetailsPhoto').src = '';
    document.getElementById('editCivDetailsPhoto').style.display = 'none';
    document.getElementById('editCivDetailsPhotoPlaceholder').style.display = 'flex';
    document.getElementById('editCivDetailsRemovePhoto').style.display = 'none';
    document.getElementById('editCivDetailsPhotoInput').value = '';
  };

  // Settings search functionality
  window.filterSettings = function(query) {
    const settingsGrid = document.getElementById('settingsGrid');
    const clearBtn = document.getElementById('settingsSearchClear');
    
    if (!settingsGrid) return;
    
    const cards = settingsGrid.querySelectorAll('[id$="Card"]');
    let visibleCount = 0;
    
    cards.forEach(card => {
      const title = card.querySelector('h5');
      const description = card.querySelector('p:not([style*="italic"])');
      
      if (title && description) {
        const titleText = title.textContent.toLowerCase();
        const descText = description.textContent.toLowerCase();
        const searchQuery = query.toLowerCase();
        
        if (titleText.includes(searchQuery) || descText.includes(searchQuery)) {
          card.style.display = 'block';
          visibleCount++;
        } else {
          card.style.display = 'none';
        }
      }
    });
    
    // Show/hide clear button
    if (query.trim()) {
      clearBtn.style.display = 'block';
    } else {
      clearBtn.style.display = 'none';
    }
  };

  window.clearSettingsSearch = function() {
    const searchInput = document.getElementById('settingsSearchInput');
    const clearBtn = document.getElementById('settingsSearchClear');
    
    if (searchInput) {
      searchInput.value = '';
      filterSettings('');
    }
    
    if (clearBtn) {
      clearBtn.style.display = 'none';
    }
  };

  // 10-Codes modal functions
  window.openTenCodesModal = function() {
    document.getElementById('tenCodesModal').style.display = 'flex';
    // Clear search input when opening modal
    const searchInput = document.getElementById('tenCodesSearchInput');
    if (searchInput) {
      searchInput.value = '';
    }
    loadTenCodes();
  };

  window.closeTenCodesModal = function() {
    document.getElementById('tenCodesModal').style.display = 'none';
  };

  window.showNoTenCodesPermissionModal = function() {
    showCustomModal(
      'Permission Required',
      'You do not have permission to manage 10-Codes. Request the manage community settings permission from your community administrator.',
      'info'
    );
  };

  // Load 10-codes from community data
  function loadTenCodes() {
    const tbody = document.getElementById('tcTableBody');
    if (!tbody) return;

    // Get tenCodes from community data - try different possible structures
    let tenCodes = [];
    if (window.community?.community?.tenCodes) {
      tenCodes = window.community.community.tenCodes;
    } else if (window.community?.tenCodes) {
      tenCodes = window.community.tenCodes;
    }

    // Store the original tenCodes for filtering
    window.allTenCodes = tenCodes;

    // Apply current filter if any
    filterTenCodes();
  }


  // Filter 10-codes based on search input
  function filterTenCodes() {
    const tbody = document.getElementById('tcTableBody');
    const table = document.getElementById('tcTable');
    const emptyState = document.getElementById('tcEmptyState');
    const searchInput = document.getElementById('tenCodesSearchInput');
    if (!tbody || !searchInput) return;

    const searchTerm = searchInput.value.toLowerCase().trim();
    const allTenCodes = window.allTenCodes || [];

    if (allTenCodes.length === 0) {
      if (table) table.style.display = 'none';
      if (emptyState) {
        emptyState.innerHTML = '<i class="fa fa-bullhorn"></i><p>No 10-codes configured yet</p><p class="sub">Add your first 10-code to get started</p>';
        emptyState.style.display = 'block';
      }
      return;
    }

    // Filter tenCodes based on search term
    const filteredTenCodes = allTenCodes.filter(code => {
      if (!searchTerm) return true;
      return code.code.toLowerCase().includes(searchTerm) ||
             code.description.toLowerCase().includes(searchTerm);
    });

    if (filteredTenCodes.length === 0) {
      if (table) table.style.display = 'none';
      if (emptyState) {
        emptyState.innerHTML = '<i class="fa fa-search"></i><p>No 10-codes found</p><p class="sub">Try adjusting your search terms</p>';
        emptyState.style.display = 'block';
      }
      return;
    }

    // Show table, hide empty state
    if (table) table.style.display = '';
    if (emptyState) emptyState.style.display = 'none';

    let html = '';
    filteredTenCodes.forEach((code) => {
      const escapedCode = code.code.replace(/'/g, "\\'").replace(/"/g, '\\"');
      const escapedDescription = code.description.replace(/'/g, "\\'").replace(/"/g, '\\"');
      const htmlCode = code.code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      const htmlDesc = code.description.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

      // What the code means to dispatch, when the community has said. Shown
      // beside the wording so it is obvious which code marks a unit available.
      const MEANS = { available: 'Available', busy: 'Busy', emergency: 'Emergency', 'off-duty': 'Off duty' };
      const meansLabel = MEANS[code.category] || '';
      const meansChip = meansLabel
        ? ` <span class="tcm-v-means" data-means="${code.category}">${meansLabel}</span>`
        : '';

      html += `<tr>
        <td class="tcm-v-code">${htmlCode}</td>
        <td class="tcm-v-desc">${htmlDesc}${meansChip}</td>
        <td class="tcm-v-actions">
          <button class="tcm-icon-btn" onclick="editTenCode('${code._id}', '${escapedCode}', '${escapedDescription}')" title="Edit"><i class="fa fa-pen"></i></button>
          <button class="tcm-icon-btn danger" onclick="deleteTenCode('${code._id}', '${escapedCode}')" title="Delete"><i class="fa fa-trash"></i></button>
        </td>
      </tr>`;
    });

    tbody.innerHTML = html;
  }

  // Add/Edit 10-Code modal functions
  window.openAddTenCodeModal = function() {
    document.getElementById('addEditTenCodeTitle').textContent = 'Add 10-Code';
    document.getElementById('addEditTenCodeSubmitText').textContent = 'Add 10-Code';
    document.getElementById('addEditTenCodeForm').reset();
    document.getElementById('addEditTenCodeForm').removeAttribute('data-edit-id');
    document.getElementById('addEditTenCodeModal').style.display = 'flex';
  };

  window.closeAddEditTenCodeModal = function() {
    document.getElementById('addEditTenCodeModal').style.display = 'none';
  };

  window.editTenCode = function(id, code, description) {
    document.getElementById('addEditTenCodeTitle').textContent = 'Edit 10-Code';
    document.getElementById('addEditTenCodeSubmitText').textContent = 'Update 10-Code';
    document.getElementById('tenCodeCode').value = code;
    document.getElementById('tenCodeDescription').value = description;
    const categoryEl = document.getElementById('tenCodeCategory');
    if (categoryEl) {
      const existing = (window.allTenCodes || []).find(tc => tc._id === id);
      categoryEl.value = (existing && existing.category) || '';
    }
    
    // Store the ID for updating
    document.getElementById('addEditTenCodeForm').setAttribute('data-edit-id', id);
    
    document.getElementById('addEditTenCodeModal').style.display = 'flex';
  };

  window.deleteTenCode = function(id, code) {
    showCustomConfirm(
      'Delete 10-Code',
      `Are you sure you want to delete the 10-code "${code}"? This action cannot be undone.`,
      async () => {
        try {
          const response = await fetch(`${API_URL}/api/v1/community/${communityId}/tenCodes/${id}?userId=${userId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${window.dbUser?.token || ''}`
            }
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete 10-code');
          }

          showCustomToast('10-Code deleted successfully', 'success');
          
          // Remove the 10-code from the local community object
          if (window.community?.community?.tenCodes) {
            window.community.community.tenCodes = window.community.community.tenCodes.filter(tc => tc._id !== id);
          }
          
          loadTenCodes(); // Reload the list
        } catch (error) {
          showCustomToast('Error deleting 10-code: ' + error.message, 'error');
        }
      }
    );
  };

  // Handle form submission
  document.addEventListener('DOMContentLoaded', function() {
    setupEditModalEventListeners();
    
    // 10-Code form submission
    const tenCodeForm = document.getElementById('addEditTenCodeForm');
    if (tenCodeForm) {
      tenCodeForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const code = document.getElementById('tenCodeCode').value.trim();
        const description = document.getElementById('tenCodeDescription').value.trim();
        const categoryEl = document.getElementById('tenCodeCategory');
        const category = categoryEl ? categoryEl.value : '';
        const editId = this.getAttribute('data-edit-id');
        
        if (!code || !description) {
          showCustomToast('Please fill in all fields', 'error');
          return;
        }
        
        if (editId) {
          // Update existing 10-code
          updateTenCode(editId, code, description, category);
        } else {
          // Add new 10-code
          addTenCode(code, description, category);
        }
      });
    }
  });

  // Add new 10-code
  async function addTenCode(code, description, category) {
    try {
      const response = await fetch(`${API_URL}/api/v1/community/${communityId}/tenCodes?userId=${userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${window.dbUser?.token || ''}`
        },
        body: JSON.stringify({
          code: code,
          description: description,
          category: category || '',
          isActive: true
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create 10-code');
      }

      // Get the response data to extract the ID
      const responseData = await response.json();
      
      showCustomToast('New 10-Code created successfully', 'success');
      closeAddEditTenCodeModal();
      
      // Update the local community object with the new 10-code using the real ID
      const newTenCode = {
        _id: responseData.tenCode._id,
        code: responseData.tenCode.code,
        description: responseData.tenCode.description,
        category: responseData.tenCode.category || '',
        isActive: true
      };
      
      // Ensure the tenCodes array exists and add the new code
      if (!window.community) {
        window.community = {};
      }
      if (!window.community.community) {
        window.community.community = {};
      }
      if (!window.community.community.tenCodes) {
        window.community.community.tenCodes = [];
      }
      
      // Add the new 10-code to the array
      window.community.community.tenCodes.push(newTenCode);
      loadTenCodes(); // Reload the list
    } catch (error) {
      showCustomToast('Error creating 10-code: ' + error.message, 'error');
    }
  }

  // ═══════════════════════════════════════
  //  TEN CODES IMPORT / EXPORT
  // ═══════════════════════════════════════

  window.showTcExportMenu = function() {
    showCustomConfirm(
      'Export 10-Codes',
      'Choose export format:',
      function() { exportTenCodesJSON(); },
      function() { exportTenCodesCSV(); },
      'JSON',
      'CSV'
    );
  };

  function tcTriggerDownload(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function exportTenCodesJSON() {
    var tenCodes = (window.allTenCodes || []).map(function(tc) {
      return { code: tc.code, description: tc.description, category: tc.category || '' };
    });
    tcTriggerDownload(JSON.stringify(tenCodes, null, 2), 'ten-codes.json', 'application/json');
    showCustomToast('10-Codes exported as JSON', 'success');
  }

  // The categories the API accepts. Anything else in an imported file is
  // dropped rather than sent, so one bad cell cannot fail the whole import.
  var TEN_CODE_CATEGORIES = ['available', 'busy', 'emergency', 'off-duty'];
  function tcCategory(raw) {
    var value = String(raw || '').trim().toLowerCase();
    return TEN_CODE_CATEGORIES.indexOf(value) !== -1 ? value : '';
  }

  function exportTenCodesCSV() {
    var rows = [['code', 'description', 'category']];
    (window.allTenCodes || []).forEach(function(tc) {
      var code = String(tc.code || '').replace(/"/g, '""');
      var desc = String(tc.description || '').replace(/"/g, '""');
      rows.push([
        (code.indexOf(',') >= 0 || code.indexOf('"') >= 0) ? '"' + code + '"' : code,
        (desc.indexOf(',') >= 0 || desc.indexOf('"') >= 0) ? '"' + desc + '"' : desc,
        tcCategory(tc.category)
      ]);
    });
    var csv = rows.map(function(r) { return r.join(','); }).join('\n');
    tcTriggerDownload(csv, 'ten-codes.csv', 'text/csv');
    showCustomToast('10-Codes exported as CSV', 'success');
  }

  window.importTenCodesFile = function(input) {
    var file = input.files[0];
    if (!file) return;
    input.value = '';

    var reader = new FileReader();
    reader.onload = function(e) {
      var text = e.target.result;
      var isCSV = file.name.toLowerCase().endsWith('.csv');

      try {
        var parsed;
        if (isCSV) {
          parsed = parseTenCodesCSV(text);
        } else {
          parsed = parseTenCodesJSON(text);
        }

        showCustomConfirm(
          'Import 10-Codes',
          'This will replace all ' + (window.allTenCodes || []).length + ' current 10-codes with ' + parsed.length + ' imported codes. Continue?',
          async function() {
            try {
              var response = await fetch(API_URL + '/api/v1/community/' + communityId + '/tenCodes/bulk?userId=' + (userId || ''), {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': 'Bearer ' + (window.dbUser?.token || '')
                },
                body: JSON.stringify(parsed)
              });

              if (!response.ok) {
                var errorData = await response.json();
                throw new Error(errorData.error || 'Failed to import 10-codes');
              }

              var data = await response.json();

              // Update local community data
              if (window.community?.community) {
                window.community.community.tenCodes = data.tenCodes || [];
              }

              loadTenCodes();
              showCustomToast('10-Codes imported successfully (' + parsed.length + ' codes)', 'success');
            } catch (err) {
              showCustomToast('Import error: ' + err.message, 'error');
            }
          }
        );
      } catch (err) {
        showCustomToast('File parse error: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
  };

  function parseTenCodesJSON(text) {
    var data = JSON.parse(text);
    if (!Array.isArray(data)) throw new Error('JSON must be an array of {code, description} objects');
    var result = [];
    data.forEach(function(item, i) {
      var code = (item.code || '').trim();
      var description = (item.description || '').trim();
      if (!code || !description) throw new Error('Item at index ' + i + ' has empty code or description');
      result.push({ code: code, description: description, category: tcCategory(item.category) });
    });
    if (result.length === 0) throw new Error('No valid 10-codes found in file');
    return result;
  }

  function parseTenCodesCSV(text) {
    var lines = tcParseCSVLines(text);
    if (lines.length < 2) throw new Error('CSV must have a header row and at least one data row');

    var result = [];
    var header = lines[0].map(function(h) { return h.trim().toLowerCase(); });
    var codeIdx = header.indexOf('code');
    var descIdx = header.indexOf('description');
    var categoryIdx = header.indexOf('category');
    // Fallback: if no recognized header, treat as 2-column (code, description)
    if (codeIdx < 0) codeIdx = 0;
    if (descIdx < 0) descIdx = 1;

    for (var i = 1; i < lines.length; i++) {
      var row = lines[i];
      if (row.length === 0 || (row.length === 1 && !row[0].trim())) continue;

      var code = (codeIdx < row.length ? row[codeIdx] : '').trim();
      var description = (descIdx < row.length ? row[descIdx] : '').trim();

      if (code && description) {
        var category = categoryIdx >= 0 && categoryIdx < row.length ? row[categoryIdx] : '';
        result.push({ code: code, description: description, category: tcCategory(category) });
      }
    }

    if (result.length === 0) throw new Error('No valid 10-codes found in CSV');
    return result;
  }

  // Robust CSV parser for ten codes (handles quoted fields with commas/newlines)
  function tcParseCSVLines(text) {
    var lines = [];
    var currentRow = [];
    var currentField = '';
    var inQuotes = false;

    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < text.length && text[i + 1] === '"') {
            currentField += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          currentField += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' || ch === '\n') {
        currentRow.push(currentField);
        currentField = '';
        lines.push(currentRow);
        currentRow = [];
        if (ch === '\r' && i + 1 < text.length && text[i + 1] === '\n') i++;
      } else {
        currentField += ch;
      }
    }
    if (currentField || currentRow.length > 0) {
      currentRow.push(currentField);
      lines.push(currentRow);
    }
    return lines;
  }

  // Update existing 10-code
  async function updateTenCode(id, code, description, category) {
    try {
      const response = await fetch(`${API_URL}/api/v1/community/${communityId}/tenCodes/${id}?userId=${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${window.dbUser?.token || ''}`
        },
        body: JSON.stringify({
          code: code,
          description: description,
          category: category || ''
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update 10-code');
      }

      showCustomToast('10-Code updated successfully', 'success');
      closeAddEditTenCodeModal();
      
      // Update the local community object with the updated 10-code
      const updatedTenCode = {
        _id: id,
        code: code,
        description: description,
        category: category || '',
        isActive: true
      };
      
      // Find and update the 10-code in the community object
      if (window.community?.community?.tenCodes) {
        const index = window.community.community.tenCodes.findIndex(tc => tc._id === id);
        if (index !== -1) {
          window.community.community.tenCodes[index] = updatedTenCode;
        }
      }
      
      loadTenCodes(); // Reload the list
    } catch (error) {
      showCustomToast('Error updating 10-code: ' + error.message, 'error');
    }
  }

  // ===== AUDIT LOGS =====

  const AUDIT_ACTION_LABELS = {
    'role.created': 'Created role',
    'role.deleted': 'Deleted role',
    'role.renamed': 'Renamed role',
    'role.permissions_updated': 'Updated role permissions',
    'role.member_added': 'Added member to role',
    'role.member_removed': 'Removed member from role',
    'department.created': 'Created department',
    'department.updated': 'Updated department',
    'department.deleted': 'Deleted department',
    'member.joined': 'Joined community',
    'member.approved': 'Approved member',
    'member.kicked': 'Kicked member',
    'member.removed': 'Removed member',
    'member.left': 'Left community',
    'member.banned': 'Banned member',
    'member.unbanned': 'Unbanned member',
    'department.member_approved': 'Approved department member',
    'department.member_declined': 'Declined department member',
    'department.member_removed': 'Removed department member',
    'settings.updated': 'Updated community settings',
    'invite.created': 'Created invite code',
    'invite.deleted': 'Deleted invite code',
    'penal_codes.updated': 'Updated penal codes',
    'fines.updated': 'Updated fines',
    'ten_codes.updated': 'Updated ten codes',
    'event.created': 'Created event',
    'event.updated': 'Updated event',
    'event.deleted': 'Deleted event',
    'role.reordered': 'Reordered roles',
    'most_wanted.created': 'Added to Most Wanted',
    'most_wanted.updated': 'Updated Most Wanted',
    'most_wanted.status_changed': 'Changed Most Wanted status',
    'most_wanted.deleted': 'Removed from Most Wanted',
    'most_wanted.reordered': 'Reordered Most Wanted',
    'rank.created': 'Created rank',
    'rank.updated': 'Updated rank',
    'rank.deleted': 'Deleted rank',
    'rank.assigned': 'Assigned rank',
    'rank.auto_promoted': 'Auto-promoted member',
    'rank.reordered': 'Reordered ranks',
    'tone.sent': 'Sent tone',
    'tone_default.updated': 'Updated default tone',
    'tone_group.created': 'Created tone group',
    'tone_group.deleted': 'Deleted tone group',
    'tone_sound.created': 'Created tone sound',
    'tone_sound.updated': 'Updated tone sound',
    'tone_sound.deleted': 'Deleted tone sound',
    'rp_promotion.posted': 'Posted server promotion',
    'rp_promotion.removed': 'Removed server promotion',
    'rp_promotion.banned': 'Banned from promotions',
    'rp_promotion.ban_reversed': 'Reversed promotion ban',
    'community.pending_deletion_scheduled': 'Scheduled community deletion',
    'community.pending_deletion_restored': 'Restored community',
    'community.force_deleted': 'Force-deleted community',
  };

  // Fallback for any action not explicitly mapped above: turn
  // "some_category.some_verb" into "Some verb some category" so the log never
  // shows a raw dotted string.
  function humanizeAuditAction(action) {
    if (!action) return 'Unknown action';
    if (AUDIT_ACTION_LABELS[action]) return AUDIT_ACTION_LABELS[action];
    const dot = action.lastIndexOf('.');
    if (dot === -1) return action;
    const verb = action.slice(dot + 1).replace(/_/g, ' ');
    const subject = action.slice(0, dot).replace(/_/g, ' ');
    return verb.charAt(0).toUpperCase() + verb.slice(1) + (subject ? ' ' + subject : '');
  }

  const AUDIT_CATEGORY_COLORS = {
    role: '#8b5cf6',
    department: '#f97316',
    member: '#3b82f6',
    settings: '#6b7280',
    invite: '#10b981',
    penal_codes: '#ef4444',
    fines: '#eab308',
    ten_codes: '#06b6d4',
    event: '#ec4899',
    most_wanted: '#f43f5e',
    rank: '#14b8a6',
    tone: '#0ea5e9',
    community: '#64748b',
  };

  const AUDIT_CATEGORY_ICONS = {
    role: 'fa-shield-alt',
    department: 'fa-users',
    member: 'fa-user',
    settings: 'fa-cog',
    invite: 'fa-link',
    penal_codes: 'fa-book',
    fines: 'fa-money-bill',
    ten_codes: 'fa-broadcast-tower',
    event: 'fa-calendar',
    most_wanted: 'fa-user-secret',
    rank: 'fa-ranking-star',
    tone: 'fa-bell',
    community: 'fa-city',
  };

  let auditLogsPage = 1;
  let auditLogsCategory = '';
  let auditLogsTotalPages = 1;

  function formatAuditRelativeTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);
    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString();
  }

  window.openAuditLogsModal = function() {
    document.getElementById('auditLogsModal').style.display = 'flex';
    auditLogsPage = 1;
    auditLogsCategory = '';
    // Reset filter chips
    document.querySelectorAll('.audit-filter-chip').forEach(function(chip) {
      if (chip.dataset.category === '') {
        chip.style.background = '#3b82f6';
        chip.style.color = '#fff';
        chip.style.fontWeight = '500';
      } else {
        chip.style.background = '#2d3748';
        chip.style.color = '#a0aec0';
        chip.style.fontWeight = 'normal';
      }
    });
    loadAuditLogs();
  };

  window.closeAuditLogsModal = function() {
    document.getElementById('auditLogsModal').style.display = 'none';
  };

  window.filterAuditLogs = function(category) {
    auditLogsCategory = category;
    auditLogsPage = 1;
    // Update chip styles
    document.querySelectorAll('.audit-filter-chip').forEach(function(chip) {
      if (chip.dataset.category === category) {
        chip.style.background = '#3b82f6';
        chip.style.color = '#fff';
        chip.style.fontWeight = '500';
      } else {
        chip.style.background = '#2d3748';
        chip.style.color = '#a0aec0';
        chip.style.fontWeight = 'normal';
      }
    });
    loadAuditLogs();
  };

  window.changeAuditLogsPage = function(delta) {
    const newPage = auditLogsPage + delta;
    if (newPage < 1 || newPage > auditLogsTotalPages) return;
    auditLogsPage = newPage;
    loadAuditLogs();
  };

  async function loadAuditLogs() {
    const loading = document.getElementById('auditLogsLoading');
    const listContainer = document.getElementById('auditLogsListContainer');
    const emptyState = document.getElementById('auditLogsEmptyState');
    const list = document.getElementById('auditLogsList');

    loading.style.display = 'block';
    listContainer.style.display = 'none';
    emptyState.style.display = 'none';

    try {
      let url = `${API_URL}/api/v2/community/${communityId}/audit-logs?page=${auditLogsPage}&limit=20&userId=${userId}`;
      if (auditLogsCategory) {
        url += `&category=${auditLogsCategory}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${window.dbUser?.token || ''}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit logs');
      }

      const result = await response.json();
      const logs = result.data || [];
      auditLogsTotalPages = result.pagination?.totalPages || 1;

      loading.style.display = 'none';

      if (logs.length === 0) {
        emptyState.style.display = 'block';
        return;
      }

      list.innerHTML = logs.map(function(log) {
        const color = AUDIT_CATEGORY_COLORS[log.category] || '#6b7280';
        const icon = AUDIT_CATEGORY_ICONS[log.category] || 'fa-clipboard-list';
        const label = humanizeAuditAction(log.action);
        const target = log.targetName ? ` "${log.targetName}"` : '';
        const actor = log.actorName || 'Unknown';
        const time = formatAuditRelativeTime(log.createdAt);

        return `
          <div style="display:flex; align-items:flex-start; gap:0.75rem; padding:0.85rem 1rem; border-bottom:1px solid #2d3748;">
            <div style="background:${color}20; border-radius:9999px; padding:0.5rem; flex-shrink:0; margin-top:0.1rem;">
              <i class="fa ${icon}" style="color:${color}; font-size:0.85rem; width:16px; text-align:center;"></i>
            </div>
            <div style="flex:1; min-width:0;">
              <div style="color:#fff; font-size:0.9rem; font-weight:500;">${label}${target}</div>
              <div style="color:#a0aec0; font-size:0.78rem; margin-top:0.2rem;">${actor} &middot; ${time}</div>
            </div>
          </div>
        `;
      }).join('');

      listContainer.style.display = 'block';

      // Update pagination
      const prevBtn = document.getElementById('auditLogsPrevBtn');
      const nextBtn = document.getElementById('auditLogsNextBtn');
      const pageInfo = document.getElementById('auditLogsPageInfo');

      prevBtn.disabled = auditLogsPage <= 1;
      prevBtn.style.opacity = auditLogsPage <= 1 ? '0.5' : '1';
      nextBtn.disabled = auditLogsPage >= auditLogsTotalPages;
      nextBtn.style.opacity = auditLogsPage >= auditLogsTotalPages ? '0.5' : '1';
      pageInfo.textContent = `Page ${auditLogsPage} of ${auditLogsTotalPages}`;

    } catch (error) {
      loading.style.display = 'none';
      emptyState.style.display = 'block';
      console.error('Failed to load audit logs:', error);
    }
  } 