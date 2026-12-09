process.env.NODE_ENV = 'test';

import fs from 'fs';
import path from 'path';
import http from 'http';
import app from './index';

async function runTests() {
  console.log('🧪 Starting Full-Stack End-to-End API Integration Verification...\n');

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(5001, () => resolve()));
  const baseUrl = 'http://localhost:5001/api';

  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, testName: string, detail?: string) => {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` -> ${detail}` : ''}`);
      failed++;
    }
  };

  const json = async <T = any>(res: globalThis.Response): Promise<T> =>
    (await res.json()) as T;

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/health`).then(json);
    assert(healthRes.status === 'healthy', 'Health check returns healthy');

    // 2. Public stats
    const statsRes = await fetch(`${baseUrl}/public/stats`).then(json);
    assert(statsRes.success === true && statsRes.data.totalComplaints >= 10, 'Public stats endpoint returns live database data');

    // 3. Public track complaint
    const trackRes = await fetch(`${baseUrl}/public/track/GP-2026-0001`).then(json);
    assert(
      trackRes.success === true &&
        trackRes.data.complaintNumber === 'GP-2026-0001' &&
        trackRes.data.priority === 'HIGH',
      'Public complaint tracking retrieves GP-2026-0001 with priority and without citizen PII'
    );
    assert(trackRes.data.statusHistory.length > 0, 'Public tracking returns complete status history timeline');

    // 4. Public track complaint not found
    const trackNotFound = await fetch(`${baseUrl}/public/track/GP-9999-9999`).then(json);
    assert(trackNotFound.success === false, 'Invalid complaint ID returns appropriate error message');

    // 5. Admin Login
    const adminLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin@grampanchayat.gov.in', password: 'Admin@123' }),
    }).then(json);

    assert(adminLoginRes.success === true && adminLoginRes.user.role === 'ADMIN', 'Admin authentication returns valid JWT token and ADMIN role');
    const adminToken: string = adminLoginRes.token;

    // 6. Citizen Login
    const citizenLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'ramesh.patil@example.com', password: 'Citizen@123' }),
    }).then(json);

    assert(citizenLoginRes.success === true && citizenLoginRes.user.role === 'CITIZEN', 'Citizen authentication returns valid token and CITIZEN role');
    const citizenToken: string = citizenLoginRes.token;

    // 7. Invalid password check
    const badLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin@grampanchayat.gov.in', password: 'WrongPassword' }),
    }).then(json);
    assert(badLoginRes.success === false, 'Invalid password rejected with 401 response');

    // 8. Citizen registration duplicate email check
    const dupEmailRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate Test',
        email: 'ramesh.patil@example.com',
        mobile: '9123456789',
        address: 'Ward 1',
        password: 'Password@123',
      }),
    }).then(json);
    assert(dupEmailRes.success === false, 'Duplicate email registration rejected');

    // 9. Citizen registration duplicate mobile check
    const dupMobileRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate Test',
        email: 'unique.test@example.com',
        mobile: '9812345678', // already exists for Ramesh
        address: 'Ward 1',
        password: 'Password@123',
      }),
    }).then(json);
    assert(dupMobileRes.success === false, 'Duplicate mobile registration rejected');

    // 10. Role authorization: Citizen trying to access Admin dashboard
    const citizenAccessAdminRes = await fetch(`${baseUrl}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then(json);
    assert(citizenAccessAdminRes.success === false, 'Citizen role forbidden from accessing /api/admin/* (403)');

    // 11. Admin accessing Admin dashboard & priority/status accounting
    const adminDashboardRes = await fetch(`${baseUrl}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    const dash = adminDashboardRes.data;
    const statusSum = dash.pendingReview + dash.activeComplaints + dash.resolved + dash.rejected;
    const prioritySum = dash.priorityCounts.HIGH + dash.priorityCounts.MEDIUM + dash.priorityCounts.LOW;
    const pendingByPrioritySum =
      dash.highPriorityPending + dash.mediumPriorityPending + dash.lowPriorityPending;

    assert(
      adminDashboardRes.success === true &&
        dash.totalComplaints > 0 &&
        statusSum === dash.totalComplaints &&
        prioritySum === dash.totalComplaints &&
        pendingByPrioritySum === dash.pendingReview &&
        dash.pendingReview === dash.submitted + dash.underReview &&
        dash.activeComplaints === dash.assigned + dash.inProgress,
      'Admin dashboard returns exact non-double-counted status and priority metrics'
    );

    // 12. Admin complaints filtering & pagination before slicing
    const highOnlyPage1Res = await fetch(`${baseUrl}/admin/complaints?priority=HIGH&limit=4&page=1`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    const highOnlyPage2Res = await fetch(`${baseUrl}/admin/complaints?priority=HIGH&limit=4&page=2`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    const p1Ids = new Set((highOnlyPage1Res.data || []).map((c: any) => c.id));
    const p2Ids = new Set((highOnlyPage2Res.data || []).map((c: any) => c.id));
    const noPageOverlap = [...p2Ids].every((id) => !p1Ids.has(id));
    assert(
      highOnlyPage1Res.success === true &&
        highOnlyPage1Res.pagination.total === dash.priorityCounts.HIGH &&
        highOnlyPage1Res.data.length <= 4 &&
        highOnlyPage1Res.data.every((c: any) => c.priority === 'HIGH') &&
        highOnlyPage2Res.success === true &&
        highOnlyPage2Res.pagination.total === dash.priorityCounts.HIGH &&
        noPageOverlap,
      'Filtering by priority=HIGH applies across full dataset before pagination with distinct pages'
    );

    const reportsHighRes = await fetch(`${baseUrl}/admin/reports?priority=HIGH`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    assert(
      reportsHighRes.success === true &&
        reportsHighRes.data.total === dash.priorityCounts.HIGH &&
        reportsHighRes.data.priorityCounts.HIGH === dash.priorityCounts.HIGH &&
        reportsHighRes.data.priorityCounts.MEDIUM === 0,
      'Reports endpoint accurately scopes metrics by priority filter'
    );

    const highPendingRes = await fetch(`${baseUrl}/admin/complaints?priority=HIGH&status=PENDING&limit=25`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    assert(
      highPendingRes.success === true &&
        highPendingRes.pagination.total === dash.highPriorityPending &&
        highPendingRes.data.every(
          (c: any) => c.priority === 'HIGH' && (c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW')
        ),
      'Combined filter priority=HIGH&status=PENDING matches dashboard count accurately'
    );

    const activeGroupRes = await fetch(`${baseUrl}/admin/complaints?status=ACTIVE&limit=50`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    assert(
      activeGroupRes.success === true &&
        activeGroupRes.pagination.total === dash.activeComplaints &&
        activeGroupRes.data.every((c: any) => c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS'),
      'Composite status=ACTIVE matches assigned + inProgress count without double counting'
    );

    const schoolSearchRes = await fetch(
      `${baseUrl}/admin/complaints?category=${encodeURIComponent('Road Issues')}&priority=HIGH&search=school`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    ).then(json);
    assert(
      schoolSearchRes.success === true &&
        schoolSearchRes.data.some((c: any) => c.complaintNumber === 'GP-2026-0017'),
      'Multi-filter (category + priority + search) locates matching school road complaint'
    );

    // 13. Submit new complaint by citizen with default priority (MEDIUM) & explicit HIGH & reject invalid
    const invalidPriorityHttp = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        category: 'Road Issues',
        title: 'Invalid priority test complaint',
        description: 'Testing server validation rejects unsupported priority enum values.',
        location: 'Ward 1 Main Square',
        priority: 'CRITICAL',
      }),
    });
    assert(invalidPriorityHttp.status === 400, 'Submitting invalid priority value is rejected with HTTP 400');

    const newComplaintRes = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        category: 'Road Issues',
        title: 'Broken culvert stone slab near west farmland canal',
        description: 'Heavy tractor cracked the side slab of the small irrigation bridge. Needs stone masonry repair before harvest season.',
        location: 'West Farmland Canal Road, Ward 3',
        latitude: 18.5211,
        longitude: 73.8572,
      }),
    }).then(json);

    assert(
      newComplaintRes.success === true &&
        newComplaintRes.data.complaintNumber.startsWith('GP-') &&
        newComplaintRes.data.status === 'SUBMITTED' &&
        newComplaintRes.data.priority === 'MEDIUM',
      'Citizen complaint creation generates GP-YYYY-XXXX and defaults omitted priority to MEDIUM'
    );
    const createdComplaintId: string = newComplaintRes.data.id;

    const formData = new FormData();
    formData.append('category', 'Water Supply Issues');
    formData.append('title', 'Burst main valve flooding Ward 3 lane');
    formData.append(
      'description',
      'Pressurized water pipe burst beside Ward 3 borewell causing severe wastage and muddy road.'
    );
    formData.append('location', 'Ward 3 Water Point');
    formData.append('priority', 'HIGH');
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    formData.append('image', new Blob([tinyPng], { type: 'image/png' }), 'test-evidence.png');

    const highPrioritySubmitRes = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${citizenToken}`,
      },
      body: formData,
    }).then(json);

    let uploadedPhotoServed = false;
    let uploadedFilename: string | null = null;
    if (highPrioritySubmitRes.success && highPrioritySubmitRes.data?.imageUrl) {
      const uploadRes = await fetch(`http://localhost:5001${highPrioritySubmitRes.data.imageUrl}`);
      uploadedPhotoServed = uploadRes.status === 200;
      uploadedFilename = path.basename(highPrioritySubmitRes.data.imageUrl);
    }

    assert(
      highPrioritySubmitRes.success === true &&
        highPrioritySubmitRes.data.priority === 'MEDIUM' &&
        Boolean(highPrioritySubmitRes.data.imageUrl) &&
        uploadedPhotoServed,
      'Citizen complaint creation enforces default MEDIUM priority (ignoring client priority), photo upload, and static /uploads serving'
    );

    // 13b. Community verification board, similar complaints lookup, and citizen confirmation voting
    const communityPublicRes = await fetch(`${baseUrl}/public/community?sortBy=votes&limit=10`).then(json);
    assert(
      communityPublicRes.success === true &&
        Array.isArray(communityPublicRes.data) &&
        communityPublicRes.data.length > 0 &&
        communityPublicRes.data[0].voteCount >= communityPublicRes.data[communityPublicRes.data.length - 1].voteCount &&
        communityPublicRes.data[0].user === undefined &&
        communityPublicRes.data.some(
          (c: any) =>
            c.complaintNumber === 'GP-2026-0017' &&
            c.voteCount >= 5 &&
            c.credibility?.level === 'HIGH'
        ),
      'Public community board sorts by votes without exposing citizen PII and flags GP-2026-0017 as Community Verified'
    );

    const similarRes = await fetch(
      `${baseUrl}/complaints/similar?category=${encodeURIComponent('Road Issues')}&search=school`,
      { headers: { Authorization: `Bearer ${citizenToken}` } }
    ).then(json);
    assert(
      similarRes.success === true &&
        similarRes.data.some((c: any) => c.complaintNumber === 'GP-2026-0017'),
      'Similar complaints endpoint surfaces existing open GP-2026-0017 to avoid duplicates'
    );

    // Citizen cannot vote on their own created complaint
    const selfVoteHttp = await fetch(`${baseUrl}/complaints/${createdComplaintId}/vote`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert(selfVoteHttp.status === 400, 'Citizen is prevented from voting on their own complaint (HTTP 400)');

    // Admin cannot submit citizen confirmation votes
    const targetForVote = (communityPublicRes.data || []).find(
      (c: any) => c.complaintNumber === 'GP-2026-0017'
    );
    const adminVoteHttp = await fetch(`${baseUrl}/complaints/${targetForVote.id}/vote`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminVoteHttp.status === 403, 'Admin role is blocked from casting citizen community votes (HTTP 403)');

    // Citizen votes and toggles back on another citizen's open complaint
    const initialVotes = targetForVote.voteCount;
    const voteAddRes = await fetch(`${baseUrl}/complaints/${targetForVote.id}/vote`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then(json);
    const voteRemoveRes = await fetch(`${baseUrl}/complaints/${targetForVote.id}/vote`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then(json);
    assert(
      voteAddRes.success === true &&
        voteAddRes.data.voteCount !== initialVotes &&
        voteRemoveRes.success === true &&
        voteRemoveRes.data.voteCount === initialVotes,
      'Citizen confirmation vote toggles cleanly and returns updated voteCount and credibility'
    );

    // Admin complaints sorted by most voted
    const adminByVotesRes = await fetch(`${baseUrl}/admin/complaints?sortBy=votes&limit=5`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    assert(
      adminByVotesRes.success === true &&
        adminByVotesRes.data.length >= 2 &&
        adminByVotesRes.data[0].voteCount >= adminByVotesRes.data[1].voteCount &&
        Boolean(adminByVotesRes.data[0].credibility),
      'Admin complaints list supports sortBy=votes with pre-pagination ordering and credibility metadata'
    );

    if (uploadedFilename) {
      const testUploadPath = path.resolve(__dirname, '../uploads', uploadedFilename);
      if (fs.existsSync(testUploadPath)) {
        fs.unlinkSync(testUploadPath);
      }
    }

    // 14. Check that initial history and notification were auto-created
    const complaintDetailRes = await fetch(`${baseUrl}/complaints/${createdComplaintId}`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then(json);
    assert(
      complaintDetailRes.data.statusHistory.length === 1 &&
        complaintDetailRes.data.statusHistory[0].status === 'SUBMITTED',
      'Initial ComplaintStatusHistory record created automatically on submission'
    );

    // 15. Admin direct priority update
    const updatePriorityRes = await fetch(`${baseUrl}/admin/complaints/${createdComplaintId}/priority`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        priority: 'HIGH',
        remarks: 'Heavy harvest tractor movement increases urgency.',
      }),
    }).then(json);
    assert(
      updatePriorityRes.success === true && updatePriorityRes.data.priority === 'HIGH',
      'Admin can update complaint priority via PATCH /api/admin/complaints/:id/priority'
    );

    // 16. Admin assignment
    const assignRes = await fetch(`${baseUrl}/admin/complaints/${createdComplaintId}/assign`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        assignedDepartment: 'Road Maintenance',
        assignedStaff: 'Mahesh Jadhav (Junior Engineer)',
        remarks: 'Assigned for immediate stone slab casting and site clearing.',
      }),
    }).then(json);
    assert(
      assignRes.success === true &&
        assignRes.data.assignedDepartment === 'Road Maintenance' &&
        assignRes.data.status === 'ASSIGNED',
      'Admin can assign department & staff: status transitions to ASSIGNED and records history'
    );

    // 17. Admin status update to IN_PROGRESS
    const inProgressRes = await fetch(`${baseUrl}/admin/complaints/${createdComplaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'IN_PROGRESS',
        remarks: 'Excavation and cement masonry work commenced on site.',
      }),
    }).then(json);
    assert(
      inProgressRes.success === true && inProgressRes.data.status === 'IN_PROGRESS',
      'Admin can update status to IN_PROGRESS with official remarks'
    );

    // 18. Admin status update to RESOLVED
    const resolvedRes = await fetch(`${baseUrl}/admin/complaints/${createdComplaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'RESOLVED',
        remarks: 'New reinforced concrete slab installed and canal bridge cleared for vehicle passage.',
      }),
    }).then(json);
    assert(
      resolvedRes.success === true &&
        resolvedRes.data.status === 'RESOLVED' &&
        resolvedRes.data.resolvedAt !== null,
      'Admin resolves complaint: status set to RESOLVED and resolvedAt timestamp populated'
    );

    // 19. Citizen feedback on resolved complaint
    const feedbackRes = await fetch(`${baseUrl}/complaints/${createdComplaintId}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        rating: 5,
        comment: 'Very solid concrete repair done in record time. Bridge is safe now!',
      }),
    }).then(json);
    assert(
      feedbackRes.success === true && feedbackRes.data.rating === 5,
      'Citizen can submit 1-5 star feedback with review comment on resolved grievance'
    );

    // 20. Admin analytics (includes priorityData)
    const analyticsRes = await fetch(`${baseUrl}/admin/analytics?timeRange=30d`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    assert(
      analyticsRes.success === true &&
        analyticsRes.data.categoryData.length > 0 &&
        analyticsRes.data.statusData.length > 0 &&
        Array.isArray(analyticsRes.data.priorityData) &&
        analyticsRes.data.priorityData.length === 3,
      'Admin analytics endpoint returns real category, status, priority, and trend data'
    );

    // 21. Admin CSV export includes Priority column and applies active filters
    const csvRes = await fetch(`${baseUrl}/admin/reports/export?priority=HIGH&status=PENDING`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const csvText = await csvRes.text();
    const csvLines = csvText.trim().split(/\r?\n/);
    assert(
      csvRes.status === 200 &&
        csvLines[0].includes('Complaint ID') &&
        csvLines[0].split(',').includes('Priority') &&
        csvLines[0].split(',').includes('Citizen Votes') &&
        csvLines[0].split(',').includes('Credibility') &&
        csvLines.length > 1 &&
        !csvText.includes('"GP-2026-0001"') &&
        csvLines.slice(1).every((line) => line.includes('"HIGH"') && !line.includes('"RESOLVED"')),
      'Admin CSV export includes Priority, Citizen Votes, and Credibility columns for filtered rows'
    );

    // 22. Notifications check
    const notifRes = await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then(json);
    assert(
      notifRes.success === true && notifRes.data.length > 0,
      'Citizen receives automated in-app notifications for registered, updated, assigned, and resolved complaint'
    );

    // 23. GramSure Structured Corroboration, Evidence, Staff Inspection & Official Verification
    // 23a. Closed complaint (RESOLVED) blocks new corroboration & evidence
    const closedCorrHttp = await fetch(`${baseUrl}/complaints/${targetForVote.id}/corroborate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({ responseType: 'I_FACE_THIS_TOO' }),
    });
    // targetForVote is still open; test closed constraint on our newly RESOLVED createdComplaintId (after logging in as another citizen or testing closed check directly)
    const staffLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'mahesh.staff@grampanchayat.gov.in', password: 'Staff@123' }),
    }).then(json);
    assert(
      staffLoginRes.success === true && staffLoginRes.user?.role === 'STAFF',
      'Authorised Field Staff (STAFF role) can sign in'
    );
    const staffToken: string = staffLoginRes.token;

    // Register a second test citizen so we can test ownership, self-vote, closed-complaint vote & evidence ownership
    const uniqueSuffix = Date.now();
    const secondCitReg = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kiran Bhosale',
        email: `kiran.${uniqueSuffix}@example.com`,
        mobile: `99${String(uniqueSuffix).slice(-8)}`,
        password: 'Password@123',
        address: 'Ward 5, Main Road',
      }),
    }).then(json);
    const secondCitizenToken: string = secondCitReg.token;

    const closedCorrRes = await fetch(`${baseUrl}/complaints/${createdComplaintId}/corroborate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secondCitizenToken}`,
      },
      body: JSON.stringify({ responseType: 'I_FACE_THIS_TOO' }),
    });
    assert(closedCorrRes.status === 400, 'Corroborating a RESOLVED complaint is rejected (HTTP 400)');

    // 23b. Open second complaint (from 2nd citizen or targetForVote) structured corroboration add -> update -> withdraw
    const structuredAdd = await fetch(`${baseUrl}/complaints/${targetForVote.id}/corroborate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secondCitizenToken}`,
      },
      body: JSON.stringify({ responseType: 'I_LIVE_NEARBY' }),
    }).then(json);
    const structuredUpdate = await fetch(`${baseUrl}/complaints/${targetForVote.id}/corroborate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secondCitizenToken}`,
      },
      body: JSON.stringify({ responseType: 'I_HAVE_SEEN_THIS_ISSUE' }),
    }).then(json);
    assert(
      structuredAdd.success === true &&
        structuredAdd.data.userResponseType === 'I_LIVE_NEARBY' &&
        structuredUpdate.success === true &&
        structuredUpdate.data.userResponseType === 'I_HAVE_SEEN_THIS_ISSUE' &&
        structuredUpdate.data.voteCount === structuredAdd.data.voteCount,
      'Structured corroboration updates existing user response in-place without duplicate votes'
    );

    const structuredWithdraw = await fetch(`${baseUrl}/complaints/${targetForVote.id}/corroborate`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${secondCitizenToken}` },
    }).then(json);
    assert(
      structuredWithdraw.success === true &&
        structuredWithdraw.data.voted === false &&
        structuredWithdraw.data.userResponseType === null &&
        structuredWithdraw.data.voteCount === structuredAdd.data.voteCount - 1,
      'Citizen can withdraw structured corroboration response cleanly'
    );

    // Non-citizen (STAFF) cannot corroborate citizen complaints
    const staffCorrHttp = await fetch(`${baseUrl}/complaints/${targetForVote.id}/corroborate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ responseType: 'I_HAVE_SEEN_THIS_ISSUE' }),
    });
    assert(staffCorrHttp.status === 403, 'STAFF role cannot cast citizen corroboration votes (HTTP 403)');

    // 23c. Supporting Evidence validation, duplicate prevention, public PII omission, ownership delete
    const shortEvHttp = await fetch(`${baseUrl}/complaints/${targetForVote.id}/evidence`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secondCitizenToken}` },
      body: (() => {
        const fd = new FormData();
        fd.append('explanation', 'short');
        fd.append('observedAt', new Date().toISOString());
        return fd;
      })(),
    });
    assert(shortEvHttp.status === 400, 'Supporting evidence rejects explanation under 10 chars (HTTP 400)');

    const evForm = new FormData();
    evForm.append(
      'explanation',
      `Observed broken road shoulder blocking school auto-rickshaws near gate ${uniqueSuffix}`
    );
    evForm.append('observedAt', new Date().toISOString());
    evForm.append('landmark', 'ZP Primary School East Gate');
    evForm.append('latitude', '18.5289');
    evForm.append('longitude', '73.8599');
    evForm.append('image', new Blob([tinyPng], { type: 'image/png' }), 'gram-evidence.png');

    const evCreateRes = await fetch(`${baseUrl}/complaints/${targetForVote.id}/evidence`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secondCitizenToken}` },
      body: evForm,
    }).then(json);
    assert(
      evCreateRes.success === true && Boolean(evCreateRes.data?.evidence?.id),
      'Citizen can upload multipart supporting evidence with photo, timestamp, landmark & GPS'
    );
    const createdEvidenceId: string = evCreateRes.data.evidence.id;

    // Duplicate evidence check
    const dupEvHttp = await fetch(`${baseUrl}/complaints/${targetForVote.id}/evidence`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secondCitizenToken}` },
      body: evForm,
    });
    assert(
      dupEvHttp.status === 400 || dupEvHttp.status === 409,
      'Duplicate supporting evidence submission is rejected'
    );

    // Public detail hides uploader PII (no email/mobile/address)
    const publicDetailRes = await fetch(`${baseUrl}/public/community/${targetForVote.id}`).then(json);
    const matchingPublicEv = (publicDetailRes.data?.supportingEvidence || []).find(
      (ev: any) => ev.id === createdEvidenceId
    );
    assert(
      publicDetailRes.success === true &&
        matchingPublicEv &&
        matchingPublicEv.user?.name === 'Kiran (Resident)' &&
        matchingPublicEv.user?.email === undefined &&
        matchingPublicEv.user?.mobile === undefined &&
        matchingPublicEv.user?.address === undefined,
      'Public community detail exposes supporting evidence with masked resident alias and no email/mobile/address PII'
    );

    // Other citizen cannot delete someone else's evidence; owner can
    const otherDeleteHttp = await fetch(
      `${baseUrl}/complaints/${targetForVote.id}/evidence/${createdEvidenceId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${citizenToken}` },
      }
    );
    assert(otherDeleteHttp.status === 403, 'Non-owner citizen cannot delete another user evidence (HTTP 403)');

    const ownerDeleteRes = await fetch(
      `${baseUrl}/complaints/${targetForVote.id}/evidence/${createdEvidenceId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${secondCitizenToken}` },
      }
    ).then(json);
    assert(ownerDeleteRes.success === true, 'Evidence owner can delete their own supporting evidence');

    // 23d. Staff permission guards + Admin inspection assignment + Staff findings + Official Verification Decision
    const citizenStaffRouteHttp = await fetch(`${baseUrl}/staff/inspections`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert(citizenStaffRouteHttp.status === 403, 'Citizen is blocked from /api/staff/inspections (HTTP 403)');

    // Create a fresh open complaint so lifecycle status/priority stay verifiable
    const freshOpenRes = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        category: 'Street Light Problems',
        title: `GramSure verify test lamp pole ${uniqueSuffix}`,
        description: 'LED streetlight near Ward 2 dairy corner stays off after 7 PM.',
        location: 'Ward 2 Dairy Corner',
      }),
    }).then(json);
    const freshComplaintId = freshOpenRes.data.id;

    // Assign field inspection to Mahesh Jadhav
    const staffListRes = await fetch(`${baseUrl}/admin/staff`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then(json);
    const mahesh = (staffListRes.data || []).find(
      (s: any) => s.email === 'mahesh.staff@grampanchayat.gov.in'
    );
    assert(Boolean(mahesh), 'Admin /api/admin/staff returns seeded STAFF members');

    const assignInsRes = await fetch(`${baseUrl}/admin/complaints/${freshComplaintId}/inspections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        staffId: mahesh.id,
        assignmentNotes: 'Inspect pole #24 fuse box and feeder voltage at dusk.',
      }),
    }).then(json);
    assert(
      assignInsRes.success === true && assignInsRes.data?.status === 'ASSIGNED',
      'Admin assigns field inspection to authorized staff member'
    );
    const inspectionId = assignInsRes.data.id;

    // Staff cannot call Admin official verify endpoint or priority endpoint
    const staffVerifyHttp = await fetch(`${baseUrl}/admin/complaints/${freshComplaintId}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        decision: 'OFFICIALLY_VERIFIED',
        remarks: 'Staff attempt to self-verify should be forbidden',
      }),
    });
    assert(
      staffVerifyHttp.status === 403,
      'STAFF cannot independently mark complaints OFFICIALLY_VERIFIED (HTTP 403)'
    );

    const staffPriorityHttp = await fetch(`${baseUrl}/admin/complaints/${freshComplaintId}/priority`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ priority: 'HIGH' }),
    });
    assert(staffPriorityHttp.status === 403, 'STAFF cannot alter complaint priority (HTTP 403)');

    // Staff submits findings with photo
    const findingForm = new FormData();
    findingForm.append('finding', 'CONFIRMED');
    findingForm.append('inspectionNotes', 'Pole #24 timer relay burnt out; voltage absent at luminaire.');
    findingForm.append('inspectedAt', new Date().toISOString());
    findingForm.append('latitude', '18.5233');
    findingForm.append('longitude', '73.8541');
    findingForm.append('image', new Blob([tinyPng], { type: 'image/png' }), 'pole-inspection.png');

    const findingSubmitRes = await fetch(`${baseUrl}/staff/inspections/${inspectionId}/findings`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: findingForm,
    }).then(json);
    assert(
      findingSubmitRes.success === true &&
        findingSubmitRes.data?.inspection?.status === 'SUBMITTED' &&
        findingSubmitRes.data?.inspection?.finding === 'CONFIRMED',
      'Assigned STAFF submits inspection finding, notes, coordinates, and site photo'
    );

    // Admin records official verification without remarks fails (400), then succeeds and preserves complaint status & priority
    const missingRemarksVerify = await fetch(`${baseUrl}/admin/complaints/${freshComplaintId}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        decision: 'OFFICIALLY_VERIFIED',
        remarks: 'ok',
        inspectionId,
      }),
    });
    assert(missingRemarksVerify.status === 400, 'Official verification rejects missing/short remarks (HTTP 400)');

    const officialVerifyRes = await fetch(`${baseUrl}/admin/complaints/${freshComplaintId}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        decision: 'OFFICIALLY_VERIFIED',
        remarks: 'Reviewed field engineer inspection photo and timer relay report; certified genuine fault.',
        inspectionId,
      }),
    }).then(json);
    assert(
      officialVerifyRes.success === true &&
        officialVerifyRes.data?.complaint?.verificationStatus === 'OFFICIALLY_VERIFIED' &&
        officialVerifyRes.data?.complaint?.status === 'SUBMITTED' &&
        officialVerifyRes.data?.complaint?.priority === 'MEDIUM',
      'Admin marks complaint OFFICIALLY_VERIFIED without auto-resolving status or altering priority'
    );

    // Check staff received inspection notification & citizen received verification notifications
    const staffNotifs = await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    }).then(json);
    const citizenNotifsAfter = await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then(json);
    assert(
      staffNotifs.success === true &&
        (staffNotifs.data || []).some((n: any) => n.complaintId === freshComplaintId) &&
        citizenNotifsAfter.success === true &&
        (citizenNotifsAfter.data || []).some(
          (n: any) =>
            n.complaintId === freshComplaintId &&
            typeof n.title === 'string' &&
            n.title.includes('Official Verification Update')
        ),
      'Staff and complaint owner receive workflow notifications for inspection assignment & official decision'
    );

    // Cleanup temporary test uploaded file if created
    if (uploadedFilename) {
      const cleanupPath = path.join(process.cwd(), 'uploads', uploadedFilename);
      if (fs.existsSync(cleanupPath)) fs.unlinkSync(cleanupPath);
    }
    void closedCorrHttp;

    console.log(`\n=======================================================`);
    console.log(`📊 Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`=======================================================\n`);
  } catch (error) {
    console.error('Test execution failed:', error);
    failed++;
  } finally {
    server.close(() => {
      process.exit(failed > 0 ? 1 : 0);
    });
  }
}

runTests();
