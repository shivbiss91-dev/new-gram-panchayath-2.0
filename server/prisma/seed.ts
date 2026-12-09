import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Gram Panchayat Database Seeding...');

  // Clean existing records in sequence
  await prisma.feedback.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.verificationDecision.deleteMany();
  await prisma.fieldInspection.deleteMany();
  await prisma.supportingEvidence.deleteMany();
  await prisma.complaintVote.deleteMany();
  await prisma.complaintStatusHistory.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Admin@123', 10);
  const staffPasswordHash = await bcrypt.hash('Staff@123', 10);
  const citizenPasswordHash = await bcrypt.hash('Citizen@123', 10);

  // 1. Create Admin Officer
  const admin = await prisma.user.create({
    data: {
      name: 'Panchayat Officer Rajesh Shinde',
      email: 'admin@grampanchayat.gov.in',
      mobile: '9876543210',
      passwordHash,
      address: 'Gram Panchayat Bhavan, Main Road, Ward 1',
      role: 'ADMIN',
      department: 'Administration',
    },
  });

  console.log(`✅ Created Admin user: ${admin.email}`);

  // 1b. Create Authorised Field Verification Staff
  const staffData = [
    {
      name: 'Mahesh Jadhav (Junior Engineer)',
      email: 'mahesh.staff@grampanchayat.gov.in',
      mobile: '9876543211',
      passwordHash: staffPasswordHash,
      address: 'Panchayat Engineering Quarter, Ward 1',
      role: 'STAFF',
      department: 'Road Maintenance',
    },
    {
      name: 'Kishore Bhende (Water Works Supervisor)',
      email: 'kishore.staff@grampanchayat.gov.in',
      mobile: '9876543212',
      passwordHash: staffPasswordHash,
      address: 'Water Tank Compound, Ward 2',
      role: 'STAFF',
      department: 'Water Supply',
    },
    {
      name: 'Suresh Patil (Electrical Line Worker)',
      email: 'suresh.staff@grampanchayat.gov.in',
      mobile: '9876543213',
      passwordHash: staffPasswordHash,
      address: 'Panchayat Maintenance Depot, Ward 3',
      role: 'STAFF',
      department: 'Street Lighting',
    },
  ];

  const createdStaff = [];
  for (const s of staffData) {
    const st = await prisma.user.create({ data: s });
    createdStaff.push(st);
    console.log(`✅ Created Staff: ${st.name} (${st.email})`);
  }

  // 2. Create Citizens
  const citizensData = [
    {
      name: 'Ramesh Patil',
      email: 'ramesh.patil@example.com',
      mobile: '9812345678',
      passwordHash: citizenPasswordHash,
      address: 'House No. 42, North Lane, Ward 3',
      role: 'CITIZEN',
    },
    {
      name: 'Sunita Sharma',
      email: 'sunita.sharma@example.com',
      mobile: '9823456789',
      passwordHash: citizenPasswordHash,
      address: 'Plot 15, Near Gandhi Chowk, Ward 2',
      role: 'CITIZEN',
    },
    {
      name: 'Vikram Singh',
      email: 'vikram.singh@example.com',
      mobile: '9834567890',
      passwordHash: citizenPasswordHash,
      address: 'Market Yard Road, Ward 5',
      role: 'CITIZEN',
    },
    {
      name: 'Priya Kadam',
      email: 'priya.kadam@example.com',
      mobile: '9845678901',
      passwordHash: citizenPasswordHash,
      address: 'Near Zilla Parishad Primary School, Ward 4',
      role: 'CITIZEN',
    },
    {
      name: 'Anand Deshmukh',
      email: 'anand.deshmukh@example.com',
      mobile: '9856789012',
      passwordHash: citizenPasswordHash,
      address: 'Temple Street, Ward 1',
      role: 'CITIZEN',
    },
    {
      name: 'Kavita Joshi',
      email: 'kavita.joshi@example.com',
      mobile: '9867890123',
      passwordHash: citizenPasswordHash,
      address: 'School Road, Ward 4',
      role: 'CITIZEN',
    },
    {
      name: 'Sandeep Kulkarni',
      email: 'sandeep.kulkarni@example.com',
      mobile: '9878901234',
      passwordHash: citizenPasswordHash,
      address: 'Gandhi Chowk, Ward 2',
      role: 'CITIZEN',
    },
    {
      name: 'Meera Pawar',
      email: 'meera.pawar@example.com',
      mobile: '9889012345',
      passwordHash: citizenPasswordHash,
      address: 'North Lane, Ward 3',
      role: 'CITIZEN',
    },
    {
      name: 'Nitin Jadhav',
      email: 'nitin.jadhav@example.com',
      mobile: '9890123456',
      passwordHash: citizenPasswordHash,
      address: 'Market Yard, Ward 5',
      role: 'CITIZEN',
    },
    {
      name: 'Asha Bhosale',
      email: 'asha.bhosale@example.com',
      mobile: '9811223344',
      passwordHash: citizenPasswordHash,
      address: 'Bus Stand Road, Ward 1',
      role: 'CITIZEN',
    },
    {
      name: 'Prakash Shinde',
      email: 'prakash.shinde@example.com',
      mobile: '9822334455',
      passwordHash: citizenPasswordHash,
      address: 'Panchayat Colony, Ward 4',
      role: 'CITIZEN',
    },
    {
      name: 'Rekha Chavan',
      email: 'rekha.chavan@example.com',
      mobile: '9833445566',
      passwordHash: citizenPasswordHash,
      address: 'Canal Cross, Ward 3',
      role: 'CITIZEN',
    },
  ];

  const createdCitizens = [];
  for (const c of citizensData) {
    const user = await prisma.user.create({ data: c });
    createdCitizens.push(user);
    console.log(`✅ Created Citizen: ${user.name} (${user.email})`);
  }

  // 3. Create Demo Complaints
  const now = new Date();
  const daysAgo = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return d;
  };

  const complaintsList = [
    {
      complaintNumber: 'GP-2026-0001',
      userIndex: 0,
      category: 'Road Issues',
      title: 'Deep potholes on main market connecting road',
      description: 'Multiple deep potholes have formed right after the recent rainfall near the vegetable market entrance. Two two-wheelers skidded yesterday. Urgent asphalt patch repair is needed.',
      location: 'Near Vegetable Market, Ward 3 Main Road',
      latitude: 18.5204,
      longitude: 73.8567,
      imageUrl: '/samples/road-damage.svg',
      priority: 'HIGH',
      status: 'RESOLVED',
      assignedDepartment: 'Road Maintenance',
      assignedStaff: 'Mahesh Jadhav (Junior Engineer)',
      submittedAt: daysAgo(12),
      resolvedAt: daysAgo(2),
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted by citizen via Digital Portal.', changedBy: 'Ramesh Patil', createdAt: daysAgo(12) },
        { status: 'UNDER_REVIEW', remarks: 'Verified by Panchayat Inspector. Site inspection scheduled.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(11) },
        { status: 'ASSIGNED', remarks: 'Assigned to Road Maintenance team with high priority.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(10) },
        { status: 'IN_PROGRESS', remarks: 'Asphalt cold mix and bitumen gravel work underway.', changedBy: 'Mahesh Jadhav', createdAt: daysAgo(6) },
        { status: 'RESOLVED', remarks: 'Potholes fully filled and road leveling completed and certified.', changedBy: 'Mahesh Jadhav', createdAt: daysAgo(2) },
      ],
      feedback: {
        rating: 5,
        comment: 'Very fast and clean work. The road is safe for motorcycles and auto-rickshaws now. Thank you!',
      },
    },
    {
      complaintNumber: 'GP-2026-0002',
      userIndex: 1,
      category: 'Street Light Problems',
      title: 'Flickering solar street lights outside Primary Health Center',
      description: 'Three consecutive street lights outside the PHC hospital gate have been flickering or completely blacked out for the past 4 nights. Patients arriving at night face severe visibility issues.',
      location: 'Primary Health Center Gate, Gandhi Chowk, Ward 2',
      latitude: 18.5245,
      longitude: 73.8512,
      imageUrl: null,
      priority: 'HIGH',
      status: 'RESOLVED',
      assignedDepartment: 'Street Lighting',
      assignedStaff: 'Suresh Patil (Electrical Line Worker)',
      submittedAt: daysAgo(14),
      resolvedAt: daysAgo(5),
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted by citizen.', changedBy: 'Sunita Sharma', createdAt: daysAgo(14) },
        { status: 'UNDER_REVIEW', remarks: 'Checked with electrical maintenance log.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(13) },
        { status: 'ASSIGNED', remarks: 'Line worker Suresh Patil assigned with replacement battery modules.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(12) },
        { status: 'IN_PROGRESS', remarks: 'Batteries and LED fixture driver being replaced.', changedBy: 'Suresh Patil', createdAt: daysAgo(8) },
        { status: 'RESOLVED', remarks: 'Solar batteries replaced and new 60W LED fixtures tested successfully.', changedBy: 'Suresh Patil', createdAt: daysAgo(5) },
      ],
      feedback: {
        rating: 4,
        comment: 'Lights are working very brightly now. Safe for night commuters.',
      },
    },
    {
      complaintNumber: 'GP-2026-0003',
      userIndex: 2,
      category: 'Water Supply Issues',
      title: 'Underground drinking water pipeline fracture & leakage',
      description: 'The main 4-inch drinking water feeder pipeline has fractured near house #18. Clean water is bubbling onto the street for 2 hours during morning supply hours, causing low pressure downstream.',
      location: 'Lane 4, Market Yard, Ward 5',
      latitude: 18.519,
      longitude: 73.862,
      imageUrl: '/samples/water-leakage.svg',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      assignedDepartment: 'Water Supply',
      assignedStaff: 'Kishore Bhende (Water Works Supervisor)',
      submittedAt: daysAgo(5),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint registered by citizen.', changedBy: 'Vikram Singh', createdAt: daysAgo(5) },
        { status: 'UNDER_REVIEW', remarks: 'Water works dept notified immediately to halt morning pump cycle.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(5) },
        { status: 'ASSIGNED', remarks: 'Assigned to emergency repair squad.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(4) },
        { status: 'IN_PROGRESS', remarks: 'Excavation completed, pipe replacement collar clamp installation underway.', changedBy: 'Kishore Bhende', createdAt: daysAgo(2) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0004',
      userIndex: 3,
      category: 'Drainage & Sanitation',
      title: 'Overflowing storm drainage canal near Zilla Parishad school',
      description: 'The open storm drain near the primary school boundary wall is choked with plastic and silt. Foul smell and water spilling onto the pedestrian walkway where school children walk daily.',
      location: 'Boundary Wall, Zilla Parishad Primary School, Ward 4',
      latitude: 18.528,
      longitude: 73.859,
      imageUrl: null,
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      assignedDepartment: 'Sanitation',
      assignedStaff: 'Deepak Kale (Sanitation Inspector)',
      submittedAt: daysAgo(7),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint lodged by citizen.', changedBy: 'Priya Kadam', createdAt: daysAgo(7) },
        { status: 'UNDER_REVIEW', remarks: 'Health hazard near school campus flagged as priority.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(6) },
        { status: 'ASSIGNED', remarks: 'Sanitation team deployed with suction machine and silt desilting crew.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(5) },
        { status: 'IN_PROGRESS', remarks: 'Desilting 120 meters of drain in progress. 60% silt removed.', changedBy: 'Deepak Kale', createdAt: daysAgo(2) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0005',
      userIndex: 4,
      category: 'Waste Management',
      title: 'Weekly market garbage accumulation left uncollected',
      description: 'The weekly farmers market was held on Saturday and huge piles of vegetable waste and packing boxes were dumped near the ancient temple banyan tree. Stray cattle and dogs are scattering waste.',
      location: 'Behind Maruti Temple, Ward 1',
      latitude: 18.514,
      longitude: 73.854,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'ASSIGNED',
      assignedDepartment: 'Waste Management',
      assignedStaff: 'Santosh Gaikwad (Sanitation Supervisor)',
      submittedAt: daysAgo(3),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted by citizen.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(3) },
        { status: 'UNDER_REVIEW', remarks: 'Inspected by sanitary supervisor.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(2) },
        { status: 'ASSIGNED', remarks: 'Tractor trailer scheduled for morning pickup.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(1) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0006',
      userIndex: 0,
      category: 'Public Facilities',
      title: 'Broken handpump cylinder handle causing injury hazard',
      description: 'The public community handpump near the community hall has a cracked cast-iron handle that slipped off while a villager was pumping water. Needs urgent replacement of mechanical assembly.',
      location: 'Community Hall Courtyard, Ward 3',
      latitude: 18.522,
      longitude: 73.858,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(2),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint registered.', changedBy: 'Ramesh Patil', createdAt: daysAgo(2) },
        { status: 'UNDER_REVIEW', remarks: 'Estimating cost of new standard Mark-II handpump handle.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(1) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0007',
      userIndex: 1,
      category: 'Water Supply Issues',
      title: 'Contaminated tap water supply with muddy sedimentation',
      description: 'For the last 2 days the piped tap supply between 6 AM and 8 AM is coming out yellow and muddy. Multiple households in Ward 2 reported stomach upsets. Requesting immediate water testing and chlorination.',
      location: 'Ward 2 Residential Area, Gandhi Chowk East',
      latitude: 18.525,
      longitude: 73.853,
      imageUrl: '/samples/water-leakage.svg',
      priority: 'HIGH',
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(1),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Urgent complaint registered by citizen.', changedBy: 'Sunita Sharma', createdAt: daysAgo(1) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0008',
      userIndex: 2,
      category: 'Street Light Problems',
      title: 'Damaged electric post leaning dangerously over footpath',
      description: 'An old cement electric pole was hit by a tractor during sugarcane loading. It is leaning at an acute angle and live wires are hanging within 7 feet of the ground. Extreme safety hazard!',
      location: 'Sugarcane Weighing Center Junction, Ward 5',
      latitude: 18.518,
      longitude: 73.865,
      imageUrl: '/samples/street-light.svg',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      assignedDepartment: 'Street Lighting',
      assignedStaff: 'Suresh Patil (Electrical Line Worker)',
      submittedAt: daysAgo(4),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Emergency hazard reported.', changedBy: 'Vikram Singh', createdAt: daysAgo(4) },
        { status: 'UNDER_REVIEW', remarks: 'Coordinated with MSEDCL electricity board substation.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(4) },
        { status: 'ASSIGNED', remarks: 'Joint repair crew dispatched with crane.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(3) },
        { status: 'IN_PROGRESS', remarks: 'Power turned off in sector, new pole erection work in progress.', changedBy: 'Suresh Patil', createdAt: daysAgo(1) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0009',
      userIndex: 3,
      category: 'Road Issues',
      title: 'Erosion of bridge shoulder wall on irrigation canal crossing',
      description: 'The stone masonry retaining wall of the small culvert canal bridge has eroded during flash floods. The road width has narrowed from 18 feet to 10 feet. Vehicles risk falling into the irrigation canal.',
      location: 'Minor Canal Culvert, Ward 4 to Village Outer Link',
      latitude: 18.531,
      longitude: 73.861,
      imageUrl: '/samples/road-damage.svg',
      priority: 'HIGH',
      status: 'ASSIGNED',
      assignedDepartment: 'Road Maintenance',
      assignedStaff: 'Mahesh Jadhav (Junior Engineer)',
      submittedAt: daysAgo(8),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted.', changedBy: 'Priya Kadam', createdAt: daysAgo(8) },
        { status: 'UNDER_REVIEW', remarks: 'Surveyed by Panchayat civil engineer.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(6) },
        { status: 'ASSIGNED', remarks: 'Tender work order issued to masonry contractor.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(3) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0010',
      userIndex: 4,
      category: 'Drainage & Sanitation',
      title: 'Stagnant wastewater pooling behind Panchayat Anganwadi center',
      description: 'Wastewater from neighboring houses collects in a low-lying ditch right behind the Anganwadi children play area. Dense mosquito breeding and high risk of dengue. Needs lime powder and pipe diversion.',
      location: 'Anganwadi Center 2, Ward 1 South',
      latitude: 18.513,
      longitude: 73.856,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'RESOLVED',
      assignedDepartment: 'Sanitation',
      assignedStaff: 'Deepak Kale (Sanitation Inspector)',
      submittedAt: daysAgo(18),
      resolvedAt: daysAgo(9),
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint registered by citizen.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(18) },
        { status: 'UNDER_REVIEW', remarks: 'Anganwadi worker confirmed the complaint.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(17) },
        { status: 'ASSIGNED', remarks: 'Sanitation crew dispatched for drain laying and spraying.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(15) },
        { status: 'IN_PROGRESS', remarks: 'Laying 40-meter PVC outflow pipe and filling ditch with soil.', changedBy: 'Deepak Kale', createdAt: daysAgo(12) },
        { status: 'RESOLVED', remarks: 'Ditch filled, pipe connected to main drain, malathion mosquito fogging completed.', changedBy: 'Deepak Kale', createdAt: daysAgo(9) },
      ],
      feedback: {
        rating: 5,
        comment: 'Excellent prompt action! The Anganwadi children can now play safely outdoors.',
      },
    },
    {
      complaintNumber: 'GP-2026-0011',
      userIndex: 0,
      category: 'Other',
      title: 'Stray cattle causing traffic blockade near Panchayat bus stop',
      description: 'More than 15 unclaimed stray cows and bulls sit across the narrow main road near the bus stop during peak evening hours, causing frequent traffic jams and minor accidents.',
      location: 'Central Bus Stand, Ward 3',
      latitude: 18.521,
      longitude: 73.855,
      imageUrl: null,
      priority: 'LOW',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(4),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint received.', changedBy: 'Ramesh Patil', createdAt: daysAgo(4) },
        { status: 'UNDER_REVIEW', remarks: 'Notice served to local cattle owners and coordinating with Gaushala.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(2) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0012',
      userIndex: 1,
      category: 'Waste Management',
      title: 'Non-functioning garbage collection vehicle in sector B',
      description: 'The door-to-door waste collection vehicle has not visited Ward 2 for past 6 days. Residents are piling garbage bags at street corners which stray dogs are pulling apart.',
      location: 'Ward 2, Lane 3 & 4',
      latitude: 18.526,
      longitude: 73.852,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'RESOLVED',
      assignedDepartment: 'Waste Management',
      assignedStaff: 'Santosh Gaikwad (Sanitation Supervisor)',
      submittedAt: daysAgo(16),
      resolvedAt: daysAgo(11),
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted.', changedBy: 'Sunita Sharma', createdAt: daysAgo(16) },
        { status: 'UNDER_REVIEW', remarks: 'Investigated garbage vehicle breakdown status.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(15) },
        { status: 'ASSIGNED', remarks: 'Backup e-rickshaw garbage collector rerouted to Ward 2.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(14) },
        { status: 'IN_PROGRESS', remarks: 'Cleaning street corners and resuming morning round.', changedBy: 'Santosh Gaikwad', createdAt: daysAgo(12) },
        { status: 'RESOLVED', remarks: 'Ward 2 cleared and regular daily collection schedule restored.', changedBy: 'Santosh Gaikwad', createdAt: daysAgo(11) },
      ],
      feedback: {
        rating: 4,
        comment: 'Daily collection restarted. Please ensure vehicles are serviced regularly.',
      },
    },
    {
      complaintNumber: 'GP-2026-0013',
      userIndex: 2,
      category: 'Public Facilities',
      title: 'Broken boundary gate and vandalized benches in Gram Panchayat garden',
      description: 'The iron gate of the public children park has fallen off its hinges and 2 concrete benches are broken. Stray animals enter during nights.',
      location: 'Gram Panchayat Public Garden, Ward 5',
      latitude: 18.517,
      longitude: 73.863,
      imageUrl: null,
      priority: 'LOW',
      status: 'REJECTED',
      assignedDepartment: 'Public Facilities',
      assignedStaff: 'Rajesh Shinde',
      submittedAt: daysAgo(20),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted.', changedBy: 'Vikram Singh', createdAt: daysAgo(20) },
        { status: 'UNDER_REVIEW', remarks: 'Site inspection conducted.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(19) },
        { status: 'REJECTED', remarks: 'This garden is under the Zilla Parishad Forest Division jurisdiction, not Gram Panchayat property. Official complaint forwarded to Zilla Parishad forest officer.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(18) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0014',
      userIndex: 3,
      category: 'Water Supply Issues',
      title: 'Low water pressure at terminal end of pipeline',
      description: 'The houses located at the tail end of Ward 4 get less than 15 minutes of trickling water because valves in middle wards are opened excessively.',
      location: 'Tail-end Sector, Ward 4',
      latitude: 18.529,
      longitude: 73.864,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'ASSIGNED',
      assignedDepartment: 'Water Supply',
      assignedStaff: 'Kishore Bhende (Water Works Supervisor)',
      submittedAt: daysAgo(6),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted.', changedBy: 'Priya Kadam', createdAt: daysAgo(6) },
        { status: 'UNDER_REVIEW', remarks: 'Water valve regulation timings being re-evaluated.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(5) },
        { status: 'ASSIGNED', remarks: 'Water operator assigned to balance distribution line valves.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(3) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0015',
      userIndex: 4,
      category: 'Road Issues',
      title: 'Fallen tree branch blocking village link road after thunderstorm',
      description: 'A heavy branch from an old neem tree broke during yesterday storm and is blocking 80% of the village connecting link road.',
      location: 'Village Outer Link Road, Ward 1 North',
      latitude: 18.511,
      longitude: 73.851,
      imageUrl: null,
      priority: 'HIGH',
      status: 'RESOLVED',
      assignedDepartment: 'Road Maintenance',
      assignedStaff: 'Mahesh Jadhav (Junior Engineer)',
      submittedAt: daysAgo(10),
      resolvedAt: daysAgo(8),
      histories: [
        { status: 'SUBMITTED', remarks: 'Emergency road obstruction reported.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(10) },
        { status: 'UNDER_REVIEW', remarks: 'Chainsaw and JCB loader dispatched.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(10) },
        { status: 'ASSIGNED', remarks: 'Road clearance team assigned.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(9) },
        { status: 'IN_PROGRESS', remarks: 'Cutting branch and hauling wood away from traffic lane.', changedBy: 'Mahesh Jadhav', createdAt: daysAgo(9) },
        { status: 'RESOLVED', remarks: 'Branch removed, road completely swept and traffic restored.', changedBy: 'Mahesh Jadhav', createdAt: daysAgo(8) },
      ],
      feedback: {
        rating: 5,
        comment: 'Cleared within 24 hours of thunderstorm. Very quick response!',
      },
    },
    {
      complaintNumber: 'GP-2026-0016',
      userIndex: 0,
      category: 'Street Light Problems',
      title: 'Dark corner at girls high school junction',
      description: 'No street light exists at the three-way junction near the Girls High School. Students returning from evening tuition classes feel insecure. Requesting installation of a solar LED pole.',
      location: 'Girls High School Junction, Ward 3',
      latitude: 18.523,
      longitude: 73.859,
      imageUrl: '/samples/street-light.svg',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      assignedDepartment: 'Street Lighting',
      assignedStaff: 'Suresh Patil (Electrical Line Worker)',
      submittedAt: daysAgo(9),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Citizen submitted lighting request.', changedBy: 'Ramesh Patil', createdAt: daysAgo(9) },
        { status: 'UNDER_REVIEW', remarks: 'Inspected with school principal.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(7) },
        { status: 'ASSIGNED', remarks: 'Approved under Panchayat women safety infrastructure fund.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(5) },
        { status: 'IN_PROGRESS', remarks: 'Foundation footing for pole completed, electrical pole being erected.', changedBy: 'Suresh Patil', createdAt: daysAgo(2) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0017',
      userIndex: 3,
      category: 'Road Issues',
      title: 'Severe road damage and sunken asphalt near school gate',
      description: 'A wide section of tar road has caved in right outside the Zilla Parishad Primary School crossing, collecting rainwater and forcing school buses and bicycles onto the narrow shoulder.',
      location: 'Near the School, Main Gate Approach, Ward 4',
      latitude: 18.5284,
      longitude: 73.8594,
      imageUrl: '/samples/road-damage.svg',
      priority: 'HIGH',
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(1),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Submitted with site photograph highlighting road damage near the school.', changedBy: 'Priya Kadam', createdAt: daysAgo(1) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0018',
      userIndex: 0,
      category: 'Water Supply Issues',
      title: 'Leaking sluice valve chamber flooding residential lane',
      description: 'The main brass sluice valve inside the masonry pit near Water Tank Road has blown its gasket, flooding the lane whenever overhead tank pumping starts.',
      location: 'Water Tank Road, Ward 3',
      latitude: 18.5218,
      longitude: 73.8548,
      imageUrl: '/samples/water-leakage.svg',
      priority: 'HIGH',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(2),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint logged with valve leak photograph.', changedBy: 'Ramesh Patil', createdAt: daysAgo(2) },
        { status: 'UNDER_REVIEW', remarks: 'Logged for emergency plumbing team verification.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(1) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0019',
      userIndex: 1,
      category: 'Street Light Problems',
      title: 'Complete street light blackout on Civil Hospital approach lane',
      description: 'Five poles along the evening ambulance access lane stopped turning on after last night feeder trip. Elderly residents and emergency visitors face pitch-black conditions.',
      location: 'Civil Hospital Approach Lane, Ward 2',
      latitude: 18.5249,
      longitude: 73.8521,
      imageUrl: '/samples/street-light.svg',
      priority: 'HIGH',
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(1),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Urgent lighting complaint submitted by citizen.', changedBy: 'Sunita Sharma', createdAt: daysAgo(1) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0020',
      userIndex: 2,
      category: 'Drainage & Sanitation',
      title: 'Blocked main storm culvert choking monsoon runoff near East Canal',
      description: 'Timber debris and agricultural plastic sacks have jammed the East Canal cross-culvert mouth, causing greywater backup toward adjacent homes.',
      location: 'East Canal Bridge, Ward 5',
      latitude: 18.5162,
      longitude: 73.8645,
      imageUrl: null,
      priority: 'HIGH',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(3),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Culvert blockage reported.', changedBy: 'Vikram Singh', createdAt: daysAgo(3) },
        { status: 'UNDER_REVIEW', remarks: 'Sanitation inspector requested JCB slot for desilting.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(2) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0021',
      userIndex: 4,
      category: 'Road Issues',
      title: 'Cracked concrete speed breaker exposing iron reinforcement rods',
      description: 'The speed breaker near High School Road has broken cleanly down the middle, leaving sharp steel rods sticking out by 2 inches.',
      location: 'High School Road, Ward 3',
      latitude: 18.5227,
      longitude: 73.8579,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(2),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted via Digital Portal.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(2) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0022',
      userIndex: 4,
      category: 'Street Light Problems',
      title: 'Two LED fixtures flickering outside dairy cooperative collection center',
      description: 'Two lamps outside the milk collection center switch off intermittently between 5 AM and 6 AM during early morning milk delivery hours.',
      location: 'Dairy Cooperative Society, Ward 1',
      latitude: 18.5149,
      longitude: 73.8535,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(4),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Reported by dairy cooperative member.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(4) },
        { status: 'UNDER_REVIEW', remarks: 'Added to electrical pole inspection sheet for Ward 1.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(3) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0023',
      userIndex: 2,
      category: 'Waste Management',
      title: 'Compost pit retaining planks damaged at solid waste yard',
      description: 'Wooden divider planks in the organic segregation bay have rotted out, causing wet kitchen compost to spill into the dry plastic sorting bay.',
      location: 'Solid Waste Processing Yard, Ward 5',
      latitude: 18.5155,
      longitude: 73.866,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(3),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Submitted for maintenance action.', changedBy: 'Vikram Singh', createdAt: daysAgo(3) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0024',
      userIndex: 4,
      category: 'Public Facilities',
      title: 'Leaking roof tiles in Gram Panchayat public reading room',
      description: 'Three terracotta roof tiles slipped near the north window of the Panchayat library reading room, dampening newspaper racks and study desks.',
      location: 'Gram Panchayat Library, Ward 1',
      latitude: 18.5138,
      longitude: 73.8551,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(5),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Library maintenance issue logged.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(5) },
        { status: 'UNDER_REVIEW', remarks: 'Caretaker inspected roof rafters; mason quote awaited.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(3) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0025',
      userIndex: 1,
      category: 'Water Supply Issues',
      title: 'Dripping public tap stand requires new brass washer',
      description: 'The public drinking tap at Hanuman Mandir Chowk keeps dripping slowly after supply hours, leaving a permanent wet patch around the plinth.',
      location: 'Hanuman Mandir Chowk, Ward 2',
      latitude: 18.5241,
      longitude: 73.8529,
      imageUrl: null,
      priority: 'LOW',
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(4),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Minor tap drip reported.', changedBy: 'Sunita Sharma', createdAt: daysAgo(4) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0026',
      userIndex: 0,
      category: 'Public Facilities',
      title: 'Repaint faded ward direction signboards at station link junction',
      description: 'The painted lettering on two metal ward directory boards has faded in sunlight, making it difficult for visiting relatives and delivery vans to locate lanes.',
      location: 'Station Link Junction, Ward 3',
      latitude: 18.5214,
      longitude: 73.8574,
      imageUrl: null,
      priority: 'LOW',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(6),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Signage repainting requested.', changedBy: 'Ramesh Patil', createdAt: daysAgo(6) },
        { status: 'UNDER_REVIEW', remarks: 'Queued with annual Gram Sabha public signage painting batch.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(4) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0027',
      userIndex: 3,
      category: 'Other',
      title: 'Overgrown congress grass weeds around weekly bazaar shed',
      description: 'Seasonal weeds have grown knee-high along the outer perimeter fencing of the Saturday bazaar shed. Trimming before the next market day would improve cleanliness.',
      location: 'Weekly Bazaar Ground, Ward 4',
      latitude: 18.5276,
      longitude: 73.8602,
      imageUrl: null,
      priority: 'LOW',
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(5),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted for routine upkeep.', changedBy: 'Priya Kadam', createdAt: daysAgo(5) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0028',
      userIndex: 0,
      category: 'Waste Management',
      title: 'Request to replace cracked blue dry-waste bin at community hall',
      description: 'The plastic dry-waste bin mounted near the community hall gate has a cracked base and needs swapping with a spare unit from Panchayat stores.',
      location: 'Community Hall Entrance, Ward 3',
      latitude: 18.5221,
      longitude: 73.8582,
      imageUrl: null,
      priority: 'LOW',
      status: 'UNDER_REVIEW',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: daysAgo(7),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Dustbin replacement requested.', changedBy: 'Ramesh Patil', createdAt: daysAgo(7) },
        { status: 'UNDER_REVIEW', remarks: 'Store inventory checked for spare 60L bins.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(5) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0029',
      userIndex: 1,
      category: 'Drainage & Sanitation',
      title: 'Cracked concrete manhole slab on narrow residential lane',
      description: 'A concrete inspection chamber cover on Old Post Office Lane has cracked across the corner under a delivery tempo wheel and poses a tripping hazard after dark.',
      location: 'Old Post Office Lane, Ward 2',
      latitude: 18.5256,
      longitude: 73.8508,
      imageUrl: null,
      priority: 'HIGH',
      status: 'ASSIGNED',
      assignedDepartment: 'Sanitation',
      assignedStaff: 'Deepak Kale (Sanitation Inspector)',
      submittedAt: daysAgo(6),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Safety hazard reported.', changedBy: 'Sunita Sharma', createdAt: daysAgo(6) },
        { status: 'UNDER_REVIEW', remarks: 'Site barricaded with warning cones.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(5) },
        { status: 'ASSIGNED', remarks: 'Pre-cast RCC slab requisition issued to Sanitation team.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(4) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0030',
      userIndex: 3,
      category: 'Road Issues',
      title: 'Muddy unpaved lane turning slippery near Kisan Nagar farms',
      description: 'Rainwater runoff has turned the 150-meter earthen stretch in Kisan Nagar into deep wheel ruts, making tractor and bicycle travel very difficult.',
      location: 'Kisan Nagar Path, Ward 4',
      latitude: 18.5302,
      longitude: 73.8625,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      assignedDepartment: 'Road Maintenance',
      assignedStaff: 'Mahesh Jadhav (Junior Engineer)',
      submittedAt: daysAgo(11),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Citizen reported muddy lane condition.', changedBy: 'Priya Kadam', createdAt: daysAgo(11) },
        { status: 'UNDER_REVIEW', remarks: 'Crushed murrum gravel approved.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(9) },
        { status: 'ASSIGNED', remarks: 'Assigned to Road Maintenance crew.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(8) },
        { status: 'IN_PROGRESS', remarks: 'Two tippers of crushed murrum spread; road roller compaction today.', changedBy: 'Mahesh Jadhav', createdAt: daysAgo(3) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0031',
      userIndex: 4,
      category: 'Street Light Problems',
      title: 'Faulty automatic timer switch keeping bazaar lights on during daytime',
      description: 'The automatic astronomical timer relay on Feeder Box 2 appears stuck, causing 6 LED street lamps along Main Bazar Road to stay lit through noon.',
      location: 'Main Bazar Road, Ward 1',
      latitude: 18.5142,
      longitude: 73.8544,
      imageUrl: null,
      priority: 'LOW',
      status: 'ASSIGNED',
      assignedDepartment: 'Street Lighting',
      assignedStaff: 'Suresh Patil (Electrical Line Worker)',
      submittedAt: daysAgo(8),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Daytime energy wastage reported.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(8) },
        { status: 'UNDER_REVIEW', remarks: 'Feeder Box 2 confirmed to need timer recalibration.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(6) },
        { status: 'ASSIGNED', remarks: 'Line worker scheduled to swap timer relay unit.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(4) },
      ],
      feedback: null,
    },
    {
      complaintNumber: 'GP-2026-0032',
      userIndex: 2,
      category: 'Water Supply Issues',
      title: 'Cracked concrete apron platform around public borewell',
      description: 'Water spilled around the community borewell in East Patel Colony was seeping under the base slab due to hairline cracks.',
      location: 'East Patel Colony, Ward 5',
      latitude: 18.5198,
      longitude: 73.8615,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'RESOLVED',
      assignedDepartment: 'Water Supply',
      assignedStaff: 'Kishore Bhende (Water Works Supervisor)',
      submittedAt: daysAgo(22),
      resolvedAt: daysAgo(16),
      histories: [
        { status: 'SUBMITTED', remarks: 'Reported by residents.', changedBy: 'Vikram Singh', createdAt: daysAgo(22) },
        { status: 'UNDER_REVIEW', remarks: 'Inspected concrete platform.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(21) },
        { status: 'ASSIGNED', remarks: 'Water works mason assigned.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(19) },
        { status: 'IN_PROGRESS', remarks: 'Re-laying cement mortar apron and runoff channel.', changedBy: 'Kishore Bhende', createdAt: daysAgo(18) },
        { status: 'RESOLVED', remarks: 'Cured waterproof platform completed and drainage connected.', changedBy: 'Kishore Bhende', createdAt: daysAgo(16) },
      ],
      feedback: {
        rating: 5,
        comment: 'No more mud around the borewell! Neat masonry work.',
      },
    },
    {
      complaintNumber: 'GP-2026-0033',
      userIndex: 1,
      category: 'Road Issues',
      title: 'Gravel patching needed on North Farm bullock-cart & tractor track',
      description: 'Routine post-monsoon leveling and gravel dressing requested along the North Farm agricultural track.',
      location: 'North Farm Track, Ward 2',
      latitude: 18.5265,
      longitude: 73.8505,
      imageUrl: null,
      priority: 'LOW',
      status: 'RESOLVED',
      assignedDepartment: 'Road Maintenance',
      assignedStaff: 'Mahesh Jadhav (Junior Engineer)',
      submittedAt: daysAgo(42),
      resolvedAt: daysAgo(35),
      histories: [
        { status: 'SUBMITTED', remarks: 'Submitted under rural track upkeep.', changedBy: 'Sunita Sharma', createdAt: daysAgo(42) },
        { status: 'UNDER_REVIEW', remarks: 'Included in quarterly farm road leveling plan.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(40) },
        { status: 'ASSIGNED', remarks: 'Grader crew assigned.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(39) },
        { status: 'IN_PROGRESS', remarks: 'Spreading coarse aggregate on ruts.', changedBy: 'Mahesh Jadhav', createdAt: daysAgo(37) },
        { status: 'RESOLVED', remarks: 'Track leveled and compacted for tractor movement.', changedBy: 'Mahesh Jadhav', createdAt: daysAgo(35) },
      ],
      feedback: {
        rating: 4,
        comment: 'Smooth work ahead of harvest haulage.',
      },
    },
    {
      complaintNumber: 'GP-2026-0034',
      userIndex: 4,
      category: 'Street Light Problems',
      title: 'Replacement of cracked outer globe diffuser at Shivaji Chowk',
      description: 'The polycarbonate outer cover of the decorative square pole at Shivaji Chowk cracked in strong winds, though the bulb still lights.',
      location: 'Shivaji Chowk, Ward 1',
      latitude: 18.5145,
      longitude: 73.8549,
      imageUrl: null,
      priority: 'LOW',
      status: 'RESOLVED',
      assignedDepartment: 'Street Lighting',
      assignedStaff: 'Suresh Patil (Electrical Line Worker)',
      submittedAt: daysAgo(48),
      resolvedAt: daysAgo(41),
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted.', changedBy: 'Anand Deshmukh', createdAt: daysAgo(48) },
        { status: 'UNDER_REVIEW', remarks: 'Ordered spare globe diffuser.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(46) },
        { status: 'ASSIGNED', remarks: 'Line worker assigned.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(44) },
        { status: 'IN_PROGRESS', remarks: 'Installing new diffuser cover.', changedBy: 'Suresh Patil', createdAt: daysAgo(42) },
        { status: 'RESOLVED', remarks: 'Diffuser fitted and waterproof gasket sealed.', changedBy: 'Suresh Patil', createdAt: daysAgo(41) },
      ],
      feedback: {
        rating: 5,
        comment: 'Thank you for fixing the cover quickly.',
      },
    },
    {
      complaintNumber: 'GP-2026-0035',
      userIndex: 2,
      category: 'Waste Management',
      title: 'Clearing dumped renovation rubble along Ring Road turn',
      description: 'Unclaimed bricks and cement plaster bags were dumped on the shoulder at Ring Road turn, narrowing the pedestrian footpath.',
      location: 'Ring Road Turn, Ward 5',
      latitude: 18.5175,
      longitude: 73.8648,
      imageUrl: null,
      priority: 'MEDIUM',
      status: 'RESOLVED',
      assignedDepartment: 'Waste Management',
      assignedStaff: 'Santosh Gaikwad (Sanitation Supervisor)',
      submittedAt: daysAgo(35),
      resolvedAt: daysAgo(29),
      histories: [
        { status: 'SUBMITTED', remarks: 'Reported dumping on shoulder.', changedBy: 'Vikram Singh', createdAt: daysAgo(35) },
        { status: 'UNDER_REVIEW', remarks: 'Confirmed rubble unclaimed.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(33) },
        { status: 'ASSIGNED', remarks: 'Tractor trolley and loader crew assigned.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(32) },
        { status: 'IN_PROGRESS', remarks: 'Hauling rubble to approved fill site.', changedBy: 'Santosh Gaikwad', createdAt: daysAgo(30) },
        { status: 'RESOLVED', remarks: 'Shoulder completely cleared and warning notice board placed.', changedBy: 'Santosh Gaikwad', createdAt: daysAgo(29) },
      ],
      feedback: {
        rating: 4,
        comment: 'Footpath is clean and accessible again.',
      },
    },
    {
      complaintNumber: 'GP-2026-0036',
      userIndex: 0,
      category: 'Other',
      title: 'Commercial billboard near state highway checkpost',
      description: 'Large commercial flex hoarding erected close to the State Highway toll checkpost junction.',
      location: 'State Highway Checkpost, Outer Boundary',
      latitude: 18.5238,
      longitude: 73.867,
      imageUrl: null,
      priority: 'LOW',
      status: 'REJECTED',
      assignedDepartment: 'Administration',
      assignedStaff: 'Rajesh Shinde',
      submittedAt: daysAgo(55),
      resolvedAt: null,
      histories: [
        { status: 'SUBMITTED', remarks: 'Complaint submitted.', changedBy: 'Ramesh Patil', createdAt: daysAgo(55) },
        { status: 'UNDER_REVIEW', remarks: 'Verified survey map boundaries.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(53) },
        { status: 'REJECTED', remarks: 'Location falls inside State PWD Highway Right-of-Way zone; forwarded to PWD Sub-Division office.', changedBy: 'Rajesh Shinde', createdAt: daysAgo(51) },
      ],
      feedback: null,
    },
  ];

  const createdComplaints: { id: string; complaintNumber: string; userId: string; priority: string; status: string }[] = [];

  for (const c of complaintsList) {
    const citizen = createdCitizens[c.userIndex];
    const createdComplaint = await prisma.complaint.create({
      data: {
        complaintNumber: c.complaintNumber,
        userId: citizen.id,
        category: c.category,
        title: c.title,
        description: c.description,
        location: c.location,
        latitude: c.latitude,
        longitude: c.longitude,
        imageUrl: c.imageUrl,
        priority: c.priority,
        status: c.status,
        assignedDepartment: c.assignedDepartment,
        assignedStaff: c.assignedStaff,
        submittedAt: c.submittedAt,
        resolvedAt: c.resolvedAt,
      },
    });
    createdComplaints.push(createdComplaint);

    // Create history records
    for (const h of c.histories) {
      await prisma.complaintStatusHistory.create({
        data: {
          complaintId: createdComplaint.id,
          status: h.status,
          remarks: h.remarks,
          changedBy: h.changedBy,
          createdAt: h.createdAt,
        },
      });
    }

    // Create Feedback if resolved and present
    if (c.feedback) {
      await prisma.feedback.create({
        data: {
          complaintId: createdComplaint.id,
          userId: citizen.id,
          rating: c.feedback.rating,
          comment: c.feedback.comment,
          createdAt: c.resolvedAt || new Date(),
        },
      });
    }

    // Create Notifications for citizen
    await prisma.notification.create({
      data: {
        userId: citizen.id,
        complaintId: createdComplaint.id,
        title: `Complaint Update: ${c.complaintNumber}`,
        message: `Your complaint for "${c.title}" (${c.priority} priority) is currently marked as ${c.status.replace('_', ' ')}.`,
        read: c.status === 'RESOLVED',
        createdAt: c.submittedAt,
      },
    });

    console.log(`✅ Seeded complaint ${c.complaintNumber} (${c.priority} | ${c.category} - ${c.status})`);
  }

  // 4. Seed GramSure Structured Corroboration Votes (never self-voting)
  const targetVotesByNumber: Record<string, number> = {
    'GP-2026-0017': 9, // High-visibility road damage near school
    'GP-2026-0007': 8, // Contaminated tap water supply
    'GP-2026-0004': 7, // Overflowing drain near school
    'GP-2026-0003': 6, // Pipeline fracture
    'GP-2026-0001': 7, // Main market potholes
    'GP-2026-0008': 6, // Live electric pole hazard
    'GP-2026-0012': 5, // Pending urgent community issue
    'GP-2026-0018': 5,
  };

  const responseTypes = ['I_FACE_THIS_TOO', 'I_HAVE_SEEN_THIS_ISSUE', 'I_LIVE_NEARBY'] as const;

  let totalVotesSeeded = 0;
  for (let i = 0; i < createdComplaints.length; i++) {
    const comp = createdComplaints[i];
    let desiredVotes = targetVotesByNumber[comp.complaintNumber];
    if (desiredVotes === undefined) {
      if (comp.status === 'REJECTED') {
        desiredVotes = 0;
      } else if (comp.priority === 'HIGH') {
        desiredVotes = 4;
      } else if (comp.priority === 'MEDIUM') {
        desiredVotes = (i % 3) + 1; // 1..3
      } else {
        desiredVotes = i % 2; // 0..1
      }
    }

    const voters = createdCitizens.filter((u) => u.id !== comp.userId).slice(0, desiredVotes);
    for (let vIdx = 0; vIdx < voters.length; vIdx++) {
      const voter = voters[vIdx];
      await prisma.complaintVote.create({
        data: {
          complaintId: comp.id,
          userId: voter.id,
          responseType: responseTypes[(i + vIdx) % responseTypes.length],
          isLegacy: false,
        },
      });
      totalVotesSeeded++;
    }
  }
  console.log(`✅ Seeded ${totalVotesSeeded} structured corroboration responses`);

  // 5. Seed Supporting Evidence, Field Inspections & Official Verification Decisions
  const byNum = new Map(createdComplaints.map((c) => [c.complaintNumber, c]));

  const gp0017 = byNum.get('GP-2026-0017');
  if (gp0017) {
    await prisma.supportingEvidence.createMany({
      data: [
        {
          complaintId: gp0017.id,
          userId: createdCitizens[0].id,
          imageUrl: '/samples/road-damage.svg',
          explanation: 'Morning school bus had to mount the dirt shoulder because water filled the sunken asphalt edge.',
          observedAt: daysAgo(1),
          landmark: 'Outside ZP Primary School Bus Stop, Ward 4',
          latitude: 18.5285,
          longitude: 73.8595,
        },
        {
          complaintId: gp0017.id,
          userId: createdCitizens[5].id,
          imageUrl: null,
          explanation: 'Observed cyclists slipping near the sunken tar patch around 8:30 AM before school assembly.',
          observedAt: daysAgo(1),
          landmark: 'School Crossing North Corner',
          latitude: 18.5283,
          longitude: 73.8592,
        },
      ],
    });

    await prisma.fieldInspection.create({
      data: {
        complaintId: gp0017.id,
        assignedById: admin.id,
        staffId: createdStaff[0].id, // Mahesh Jadhav
        assignmentNotes: 'Inspect depth of road subsidence outside primary school gate and check drainage undercut.',
        status: 'ASSIGNED',
      },
    });
    await prisma.complaint.update({
      where: { id: gp0017.id },
      data: { verificationStatus: 'FIELD_VERIFICATION_REQUIRED' },
    });
  }

  const gp0007 = byNum.get('GP-2026-0007');
  if (gp0007) {
    await prisma.supportingEvidence.create({
      data: {
        complaintId: gp0007.id,
        userId: createdCitizens[0].id,
        imageUrl: '/samples/water-leakage.svg',
        explanation: 'Collected sample from Ward 2 public standpost showing cloudy yellow water during 7 AM supply.',
        observedAt: daysAgo(1),
        landmark: 'Gandhi Chowk Standpost, Ward 2',
        latitude: 18.5246,
        longitude: 73.8515,
      },
    });
    await prisma.complaint.update({
      where: { id: gp0007.id },
      data: { verificationStatus: 'FIELD_VERIFICATION_REQUIRED' },
    });
  }

  const gp0003 = byNum.get('GP-2026-0003');
  if (gp0003) {
    await prisma.fieldInspection.create({
      data: {
        complaintId: gp0003.id,
        assignedById: admin.id,
        staffId: createdStaff[1].id, // Kishore Bhende
        assignmentNotes: 'Verify underground feeder pipe fracture and check pressure drop along Lane 4.',
        status: 'SUBMITTED',
        finding: 'CONFIRMED',
        inspectionNotes: 'Inspected trench near House #18; 4-inch joint crack confirmed during morning valve pressure test.',
        photoUrl: '/samples/water-leakage.svg',
        latitude: 18.5191,
        longitude: 73.8621,
        inspectedAt: daysAgo(3),
      },
    });
    await prisma.complaint.update({
      where: { id: gp0003.id },
      data: { verificationStatus: 'FIELD_VERIFICATION_REQUIRED' },
    });
  }

  const gp0008 = byNum.get('GP-2026-0008');
  if (gp0008) {
    await prisma.fieldInspection.create({
      data: {
        complaintId: gp0008.id,
        assignedById: admin.id,
        staffId: createdStaff[2].id, // Suresh Patil
        assignmentNotes: 'Check junction box sparks reported by Ward residents.',
        status: 'SUBMITTED',
        finding: 'CONFIRMED',
        inspectionNotes: 'Moisture ingress inside corroded street-light distribution box confirmed.',
        photoUrl: '/samples/street-light.svg',
        latitude: 18.5222,
        longitude: 73.8548,
        inspectedAt: daysAgo(2),
      },
    });
    await prisma.complaint.update({
      where: { id: gp0008.id },
      data: { verificationStatus: 'FIELD_VERIFICATION_REQUIRED' },
    });
  }

  const gp0001 = byNum.get('GP-2026-0001');
  if (gp0001) {
    const revIns = await prisma.fieldInspection.create({
      data: {
        complaintId: gp0001.id,
        assignedById: admin.id,
        staffId: createdStaff[0].id,
        assignmentNotes: 'Verify pothole severity at market road entrance.',
        status: 'REVIEWED',
        finding: 'CONFIRMED',
        inspectionNotes: '3 major potholes measured (18cm depth) blocking vegetable market entrance.',
        photoUrl: '/samples/road-damage.svg',
        latitude: 18.5204,
        longitude: 73.8567,
        inspectedAt: daysAgo(10),
      },
    });
    await prisma.verificationDecision.create({
      data: {
        complaintId: gp0001.id,
        adminId: admin.id,
        decision: 'OFFICIALLY_VERIFIED',
        resultingStatus: 'OFFICIALLY_VERIFIED',
        remarks: 'Site inspection confirmed severe road damage along market approach. Certified for Road Maintenance work.',
        inspectionId: revIns.id,
        createdAt: daysAgo(10),
      },
    });
    await prisma.complaint.update({
      where: { id: gp0001.id },
      data: {
        verificationStatus: 'OFFICIALLY_VERIFIED',
        officialVerificationOutcome: 'OFFICIALLY_VERIFIED',
        officialVerifiedAt: daysAgo(10),
        officialVerifiedById: admin.id,
      },
    });
  }

  // Update verificationStatus for remaining corroborated complaints with 3-4 votes
  for (const comp of createdComplaints) {
    if (['GP-2026-0017', 'GP-2026-0007', 'GP-2026-0003', 'GP-2026-0008', 'GP-2026-0001'].includes(comp.complaintNumber)) {
      continue;
    }
    const vCount = await prisma.complaintVote.count({ where: { complaintId: comp.id } });
    if (vCount >= 5 && comp.status !== 'RESOLVED' && comp.status !== 'REJECTED') {
      await prisma.complaint.update({
        where: { id: comp.id },
        data: { verificationStatus: 'FIELD_VERIFICATION_REQUIRED' },
      });
    } else if (vCount >= 3) {
      await prisma.complaint.update({
        where: { id: comp.id },
        data: { verificationStatus: 'COMMUNITY_CORROBORATED' },
      });
    }
  }

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
