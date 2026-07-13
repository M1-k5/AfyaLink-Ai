/**
 * mockData.js — AfyaLink AI Shared Mock Data
 * --------------------------------------------
 * Updated:
 *  - region field added to hospitals
 *  - Dispatcher scoped to Nairobi + Kiambu only
 *  - All dates updated to 2026
 *  - TEST_USERS expanded to 14 users
 */

// ─────────────────────────────────────────
// TEST USERS
// API INTEGRATION: replace with POST /auth/login/
// ─────────────────────────────────────────
export const TEST_USERS = [
  { id:1,  name:"System Administrator",  email:"admin@system.go.ke",       password:"admin123", role:"system_admin",   hospital_id:null },
  { id:2,  name:"Dr. James Kariuki",     email:"admin@knh.go.ke",          password:"admin123", role:"hospital_admin", hospital_id:1 },
  { id:3,  name:"Dr. Amina Waweru",      email:"admin@nairobi.go.ke",      password:"admin123", role:"hospital_admin", hospital_id:2 },
  { id:4,  name:"Dr. Faith Njeri",       email:"admin@agakhan.go.ke",      password:"admin123", role:"hospital_admin", hospital_id:3 },
  { id:5,  name:"Dr. Peter Njoroge",     email:"doctor@knh.go.ke",         password:"admin123", role:"doctor",         hospital_id:1 },
  { id:6,  name:"Dr. Lucy Muthoni",      email:"doctor2@knh.go.ke",        password:"admin123", role:"doctor",         hospital_id:1 },
  { id:7,  name:"Dr. Samuel Gitau",      email:"doctor@nairobi.go.ke",     password:"admin123", role:"doctor",         hospital_id:2 },
  { id:8,  name:"Dr. Grace Odhiambo",    email:"doctor@agakhan.go.ke",     password:"admin123", role:"doctor",         hospital_id:3 },
  { id:9,  name:"Samuel Otieno",         email:"dispatcher@knh.go.ke",     password:"admin123", role:"dispatcher",     hospital_id:null },
  { id:10, name:"Kevin Mwenda",          email:"dispatcher@nairobi.go.ke", password:"admin123", role:"dispatcher",     hospital_id:null },
  { id:11, name:"Grace Mwangi",          email:"staff@knh.go.ke",          password:"admin123", role:"staff",          hospital_id:1 },
  { id:12, name:"Mary Akinyi",           email:"staff2@knh.go.ke",         password:"admin123", role:"staff",          hospital_id:1 },
  { id:13, name:"John Kamau",            email:"staff@nairobi.go.ke",      password:"admin123", role:"staff",          hospital_id:2 },
  { id:14, name:"Esther Wanjiru",        email:"staff@agakhan.go.ke",      password:"admin123", role:"staff",          hospital_id:3 },
];

// ─────────────────────────────────────────
// HOSPITALS
// Added: region field for dispatcher scoping
// API INTEGRATION: replace with GET /api/hospitals/
// ─────────────────────────────────────────
export const HOSPITALS = [
  {
    id:1, name:"Kenyatta National Hospital", county:"Nairobi", region:"Nairobi",
    constituency:"Dagoretti North", level:"Level 6",
    phone:"+254 20 2726300", email:"info@knh.or.ke",
    lat:-1.3009, lng:36.8073,
    beds:{ total:1800, available:320 }, icu:{ total:80, available:12 },
    blood:{ "A+":45,"A-":8,"B+":38,"B-":5,"AB+":12,"AB-":3,"O+":60,"O-":10 },
    specialists:["Neurosurgery","Cardiology","Oncology","Nephrology","Paediatrics"],
    lastUpdated:"2026-06-24T08:00:00Z",
  },
  {
    id:2, name:"Nairobi Hospital", county:"Nairobi", region:"Nairobi",
    constituency:"Kibra", level:"Level 5",
    phone:"+254 20 2845000", email:"info@nairobihospital.org",
    lat:-1.2988, lng:36.7870,
    beds:{ total:350, available:85 }, icu:{ total:30, available:8 },
    blood:{ "A+":20,"A-":4,"B+":18,"B-":2,"AB+":6,"AB-":1,"O+":30,"O-":5 },
    specialists:["Cardiology","Orthopaedics","Gastroenterology","Radiology"],
    lastUpdated:"2026-06-24T07:30:00Z",
  },
  {
    id:3, name:"Aga Khan University Hospital", county:"Nairobi", region:"Nairobi",
    constituency:"Westlands", level:"Level 5",
    phone:"+254 20 3662000", email:"info@aku.edu",
    lat:-1.2697, lng:36.8100,
    beds:{ total:254, available:60 }, icu:{ total:24, available:5 },
    blood:{ "A+":18,"A-":3,"B+":14,"B-":2,"AB+":5,"AB-":1,"O+":25,"O-":4 },
    specialists:["Neurology","Oncology","Urology","Endocrinology","Neonatology"],
    lastUpdated:"2026-06-24T09:00:00Z",
  },
  {
    id:4, name:"MP Shah Hospital", county:"Nairobi", region:"Nairobi",
    constituency:"Parklands", level:"Level 5",
    phone:"+254 20 3746000", email:"info@mpshah.org",
    lat:-1.2719, lng:36.8177,
    beds:{ total:200, available:40 }, icu:{ total:20, available:3 },
    blood:{ "A+":15,"A-":2,"B+":12,"B-":1,"AB+":4,"AB-":0,"O+":20,"O-":3 },
    specialists:["Cardiothoracic Surgery","Vascular Surgery","Haematology"],
    lastUpdated:"2026-06-24T06:45:00Z",
  },
  {
    id:5, name:"Kiambu Level 5 Hospital", county:"Kiambu", region:"Kiambu",
    constituency:"Kiambu Town", level:"Level 5",
    phone:"+254 66 22084", email:"kiambuhospital@health.go.ke",
    lat:-1.1731, lng:36.8352,
    beds:{ total:280, available:95 }, icu:{ total:16, available:6 },
    blood:{ "A+":22,"A-":4,"B+":18,"B-":2,"AB+":5,"AB-":1,"O+":28,"O-":3 },
    specialists:["General Surgery","Obstetrics","Paediatrics","Internal Medicine"],
    lastUpdated:"2026-06-24T08:15:00Z",
  },
  {
    id:6, name:"Thika Level 5 Hospital", county:"Kiambu", region:"Kiambu",
    constituency:"Thika Town", level:"Level 5",
    phone:"+254 67 22490", email:"thikahospital@health.go.ke",
    lat:-1.0332, lng:37.0693,
    beds:{ total:260, available:48 }, icu:{ total:14, available:2 },
    blood:{ "A+":14,"A-":2,"B+":10,"B-":1,"AB+":3,"AB-":0,"O+":18,"O-":2 },
    specialists:["General Surgery","Obstetrics","Internal Medicine"],
    lastUpdated:"2026-06-24T07:00:00Z",
  },
  {
    id:7, name:"Ruiru Sub-County Hospital", county:"Kiambu", region:"Kiambu",
    constituency:"Ruiru", level:"Level 4",
    phone:"+254 67 52071", email:"ruiruhospital@health.go.ke",
    lat:-1.1460, lng:36.9609,
    beds:{ total:120, available:22 }, icu:{ total:6, available:1 },
    blood:{ "A+":8,"A-":1,"B+":6,"B-":0,"AB+":2,"AB-":0,"O+":10,"O-":1 },
    specialists:["General Surgery","Obstetrics"],
    lastUpdated:"2026-06-24T07:45:00Z",
  },
  {
    id:8, name:"Gatundu Sub-County Hospital", county:"Kiambu", region:"Kiambu",
    constituency:"Gatundu South", level:"Level 4",
    phone:"+254 67 52140", email:"gatunduhospital@health.go.ke",
    lat:-1.0004, lng:36.9140,
    beds:{ total:100, available:35 }, icu:{ total:4, available:2 },
    blood:{ "A+":6,"A-":1,"B+":5,"B-":0,"AB+":1,"AB-":0,"O+":8,"O-":1 },
    specialists:["General Surgery","Obstetrics"],
    lastUpdated:"2026-06-24T08:30:00Z",
  },
  {
    id:9, name:"Karen Hospital", county:"Nairobi", region:"Nairobi",
    constituency:"Karen", level:"Level 5",
    phone:"+254 20 2103000", email:"info@karenhospital.org",
    lat:-1.3182, lng:36.7122,
    beds:{ total:180, available:70 }, icu:{ total:18, available:7 },
    blood:{ "A+":16,"A-":3,"B+":12,"B-":2,"AB+":4,"AB-":1,"O+":22,"O-":3 },
    specialists:["Orthopaedics","Oncology","Rehabilitation","Ophthalmology"],
    lastUpdated:"2026-06-24T09:15:00Z",
  },
  {
    id:10, name:"Gertrude's Children's Hospital", county:"Nairobi", region:"Nairobi",
    constituency:"Muthaiga", level:"Level 5",
    phone:"+254 20 7206000", email:"info@gertrudeschildrens.org",
    lat:-1.2601, lng:36.8034,
    beds:{ total:130, available:28 }, icu:{ total:16, available:3 },
    blood:{ "A+":12,"A-":2,"B+":10,"B-":1,"AB+":3,"AB-":0,"O+":15,"O-":2 },
    specialists:["Paediatric Surgery","Neonatology","Paediatric Oncology","Child Psychology"],
    lastUpdated:"2026-06-24T08:00:00Z",
  },
  {
    id:11, name:"Kikuyu Sub-County Hospital", county:"Kiambu", region:"Kiambu",
    constituency:"Kikuyu", level:"Level 4",
    phone:"+254 66 32108", email:"kikuyuhospital@health.go.ke",
    lat:-1.2463, lng:36.6603,
    beds:{ total:110, available:42 }, icu:{ total:4, available:2 },
    blood:{ "A+":7,"A-":1,"B+":6,"B-":0,"AB+":2,"AB-":0,"O+":9,"O-":1 },
    specialists:["General Surgery","Obstetrics","Paediatrics"],
    lastUpdated:"2026-06-24T07:00:00Z",
  },
  {
    id:12, name:"Limuru Sub-County Hospital", county:"Kiambu", region:"Kiambu",
    constituency:"Limuru", level:"Level 4",
    phone:"+254 66 73028", email:"limuruhospital@health.go.ke",
    lat:-1.1097, lng:36.6419,
    beds:{ total:90, available:18 }, icu:{ total:4, available:0 },
    blood:{ "A+":5,"A-":0,"B+":4,"B-":0,"AB+":1,"AB-":0,"O+":6,"O-":0 },
    specialists:["General Surgery","Obstetrics"],
    lastUpdated:"2026-06-24T06:30:00Z",
  },
];

// Dispatcher only sees Nairobi + Kiambu hospitals
export const DISPATCHER_HOSPITALS = HOSPITALS.filter(
  (h) => ["Nairobi","Kiambu"].includes(h.region)
);

// ─────────────────────────────────────────
// PATIENTS
// API INTEGRATION: replace with GET /api/patients/
// ─────────────────────────────────────────
export const MOCK_PATIENTS = [
  { id:"PAT-001", name:"James Mwangi",   dob:"1985-03-12", bloodGroup:"O+",  phone:"+254712345678", hospital_id:7 },
  { id:"PAT-002", name:"Amina Ochieng",  dob:"1992-07-24", bloodGroup:"A+",  phone:"+254723456789", hospital_id:5 },
  { id:"PAT-003", name:"Peter Kamau",    dob:"1978-11-05", bloodGroup:"B+",  phone:"+254734567890", hospital_id:8 },
  { id:"PAT-004", name:"Grace Njeri",    dob:"2001-01-30", bloodGroup:"AB+", phone:"+254745678901", hospital_id:6 },
  { id:"PAT-005", name:"Samuel Otieno",  dob:"1965-09-18", bloodGroup:"O-",  phone:"+254756789012", hospital_id:7 },
  { id:"PAT-006", name:"Fatuma Hassan",  dob:"1990-05-22", bloodGroup:"A-",  phone:"+254767890123", hospital_id:5 },
  { id:"PAT-007", name:"David Kipchoge", dob:"1988-12-03", bloodGroup:"B-",  phone:"+254778901234", hospital_id:8 },
  { id:"PAT-008", name:"Mary Wanjiku",   dob:"1975-08-14", bloodGroup:"O+",  phone:"+254789012345", hospital_id:6 },
];

// ─────────────────────────────────────────
// REFERRALS
// Added: autoAccepted flag, acceptedBy, overrideReason
// API INTEGRATION: replace with GET /api/referrals/
// ─────────────────────────────────────────
export const MOCK_REFERRALS = [
  {
    id:"REF-001", patientId:"PAT-001", patientName:"James Mwangi",
    sourceHospital:"Ruiru Sub-County Hospital",  sourceHospitalId:7,
    destHospital:"Kenyatta National Hospital",   destHospitalId:1,
    severity:85, priority:"High", status:"Active",
    autoAccepted:true, acceptedBy:"System (auto)", overrideReason:null,
    reason:"Severe head trauma following road accident. Requires neurosurgery.",
    doctor:"Dr. Peter Njoroge", createdAt:"2026-06-24T08:30:00Z",
    timeline:[
      { status:"Created",       time:"2026-06-24T08:30:00Z", note:"Referral initiated by Dr. Peter Njoroge", by:"Doctor" },
      { status:"Auto-Accepted", time:"2026-06-24T08:30:05Z", note:"System auto-accepted — KNH has 320 beds and 12 ICU available", by:"System" },
    ],
  },
  {
    id:"REF-002", patientId:"PAT-002", patientName:"Amina Ochieng",
    sourceHospital:"Kiambu Level 5 Hospital",     sourceHospitalId:5,
    destHospital:"Aga Khan University Hospital",  destHospitalId:3,
    severity:60, priority:"Medium", status:"Pending",
    autoAccepted:false, acceptedBy:null, overrideReason:null,
    reason:"Complicated pregnancy requiring specialist obstetric care.",
    doctor:"Dr. Samuel Gitau", createdAt:"2026-06-24T09:15:00Z",
    timeline:[
      { status:"Created", time:"2026-06-24T09:15:00Z", note:"Referral initiated by Dr. Samuel Gitau", by:"Doctor" },
      { status:"Pending", time:"2026-06-24T09:15:10Z", note:"Awaiting manual review — Aga Khan ICU at 79% capacity", by:"System" },
    ],
  },
  {
    id:"REF-003", patientId:"PAT-003", patientName:"Peter Kamau",
    sourceHospital:"Gatundu Sub-County Hospital", sourceHospitalId:8,
    destHospital:"Nairobi Hospital",              destHospitalId:2,
    severity:40, priority:"Low", status:"Completed",
    autoAccepted:true, acceptedBy:"System (auto)", overrideReason:null,
    reason:"Post-operative follow-up for appendectomy requiring specialist review.",
    doctor:"Dr. Lucy Muthoni", createdAt:"2026-06-23T14:00:00Z",
    timeline:[
      { status:"Created",       time:"2026-06-23T14:00:00Z", note:"Referral initiated", by:"Doctor" },
      { status:"Auto-Accepted", time:"2026-06-23T14:00:08Z", note:"System auto-accepted — Nairobi Hospital has capacity", by:"System" },
      { status:"Completed",     time:"2026-06-23T17:00:00Z", note:"Patient successfully transferred", by:"Hospital Admin" },
    ],
  },
  {
    id:"REF-004", patientId:"PAT-004", patientName:"Grace Njeri",
    sourceHospital:"Thika Level 5 Hospital",    sourceHospitalId:6,
    destHospital:"Kenyatta National Hospital",  destHospitalId:1,
    severity:95, priority:"High", status:"Active",
    autoAccepted:true, acceptedBy:"System (auto)", overrideReason:null,
    reason:"Critical burn injuries covering 60% of body surface. ICU required.",
    doctor:"Dr. Peter Njoroge", createdAt:"2026-06-24T07:00:00Z",
    timeline:[
      { status:"Created",       time:"2026-06-24T07:00:00Z", note:"Emergency referral initiated", by:"Doctor" },
      { status:"Auto-Accepted", time:"2026-06-24T07:00:06Z", note:"System auto-accepted — KNH ICU bed confirmed available", by:"System" },
    ],
  },
  {
    id:"REF-005", patientId:"PAT-005", patientName:"Samuel Otieno",
    sourceHospital:"Ruiru Sub-County Hospital", sourceHospitalId:7,
    destHospital:"MP Shah Hospital",            destHospitalId:4,
    severity:70, priority:"High", status:"Rejected",
    autoAccepted:false, acceptedBy:null, overrideReason:"Cath lab unavailable at MP Shah. Patient redirected to KNH.",
    reason:"Cardiac arrest — requires cardiac catheterization lab.",
    doctor:"Dr. Samuel Gitau", createdAt:"2026-06-23T11:00:00Z",
    timeline:[
      { status:"Created",          time:"2026-06-23T11:00:00Z", note:"Referral initiated", by:"Doctor" },
      { status:"Pending",          time:"2026-06-23T11:00:10Z", note:"Awaiting review — MP Shah ICU at 85% capacity", by:"System" },
      { status:"Rejected",         time:"2026-06-23T11:20:00Z", note:"Cath lab unavailable at MP Shah. Patient redirected to KNH.", by:"Hospital Admin" },
    ],
  },
  {
    id:"REF-006", patientId:"PAT-006", patientName:"Fatuma Hassan",
    sourceHospital:"Kiambu Level 5 Hospital",        sourceHospitalId:5,
    destHospital:"Gertrude's Children's Hospital",   destHospitalId:10,
    severity:55, priority:"Medium", status:"Pending",
    autoAccepted:false, acceptedBy:null, overrideReason:null,
    reason:"Child with severe malnutrition requiring paediatric specialist care.",
    doctor:"Dr. Lucy Muthoni", createdAt:"2026-06-24T10:00:00Z",
    timeline:[
      { status:"Created", time:"2026-06-24T10:00:00Z", note:"Referral initiated", by:"Doctor" },
      { status:"Pending", time:"2026-06-24T10:00:08Z", note:"Awaiting manual review — Gertrude's ICU at 81% capacity", by:"System" },
    ],
  },
  {
    id:"REF-007", patientId:"PAT-007", patientName:"David Kipchoge",
    sourceHospital:"Gatundu Sub-County Hospital", sourceHospitalId:8,
    destHospital:"Karen Hospital",               destHospitalId:9,
    severity:45, priority:"Low", status:"Completed",
    autoAccepted:true, acceptedBy:"System (auto)", overrideReason:null,
    reason:"Elective knee replacement surgery requiring orthopaedic specialist.",
    doctor:"Dr. Grace Odhiambo", createdAt:"2026-06-22T09:00:00Z",
    timeline:[
      { status:"Created",       time:"2026-06-22T09:00:00Z", note:"Referral initiated", by:"Doctor" },
      { status:"Auto-Accepted", time:"2026-06-22T09:00:07Z", note:"System auto-accepted — Karen Hospital has capacity", by:"System" },
      { status:"Completed",     time:"2026-06-22T16:00:00Z", note:"Patient transferred successfully", by:"Hospital Admin" },
    ],
  },
  {
    id:"REF-008", patientId:"PAT-008", patientName:"Mary Wanjiku",
    sourceHospital:"Thika Level 5 Hospital",       sourceHospitalId:6,
    destHospital:"Aga Khan University Hospital",   destHospitalId:3,
    severity:78, priority:"High", status:"Active",
    autoAccepted:true, acceptedBy:"System (auto)", overrideReason:null,
    reason:"Stroke with right-sided weakness. Requires neuro-imaging and specialist.",
    doctor:"Dr. Peter Njoroge", createdAt:"2026-06-24T06:45:00Z",
    timeline:[
      { status:"Created",       time:"2026-06-24T06:45:00Z", note:"Emergency initiated", by:"Doctor" },
      { status:"Auto-Accepted", time:"2026-06-24T06:45:06Z", note:"Aga Khan neurology team confirmed — beds available", by:"System" },
    ],
  },
  {
    id:"REF-009", patientId:"PAT-001", patientName:"James Mwangi",
    sourceHospital:"Kenyatta National Hospital", sourceHospitalId:1,
    destHospital:"Nairobi Hospital",             destHospitalId:2,
    severity:30, priority:"Low", status:"Completed",
    autoAccepted:true, acceptedBy:"System (auto)", overrideReason:null,
    reason:"Post-ICU step-down care and physiotherapy follow-up.",
    doctor:"Dr. Samuel Gitau", createdAt:"2026-06-21T12:00:00Z",
    timeline:[
      { status:"Created",       time:"2026-06-21T12:00:00Z", note:"Step-down referral initiated", by:"Doctor" },
      { status:"Auto-Accepted", time:"2026-06-21T12:00:08Z", note:"System auto-accepted — Nairobi Hospital confirmed", by:"System" },
      { status:"Completed",     time:"2026-06-21T15:00:00Z", note:"Patient transferred", by:"Hospital Admin" },
    ],
  },
  {
    id:"REF-010", patientId:"PAT-003", patientName:"Peter Kamau",
    sourceHospital:"Ruiru Sub-County Hospital",  sourceHospitalId:7,
    destHospital:"Kenyatta National Hospital",   destHospitalId:1,
    severity:88, priority:"High", status:"Pending",
    autoAccepted:false, acceptedBy:null, overrideReason:null,
    reason:"Suspected internal bleeding post-trauma. Requires emergency surgery.",
    doctor:"Dr. Lucy Muthoni", createdAt:"2026-06-24T11:30:00Z",
    timeline:[
      { status:"Created", time:"2026-06-24T11:30:00Z", note:"Emergency referral created", by:"Doctor" },
      { status:"Pending", time:"2026-06-24T11:30:08Z", note:"Awaiting review — KNH ICU at 85% capacity", by:"System" },
    ],
  },
  {
    id:"REF-011", patientId:"PAT-005", patientName:"Samuel Otieno",
    sourceHospital:"Kiambu Level 5 Hospital", sourceHospitalId:5,
    destHospital:"Karen Hospital",            destHospitalId:9,
    severity:50, priority:"Medium", status:"Pending",
    autoAccepted:false, acceptedBy:null, overrideReason:null,
    reason:"Chronic kidney disease requiring dialysis access surgery.",
    doctor:"Dr. Grace Odhiambo", createdAt:"2026-06-24T08:00:00Z",
    timeline:[
      { status:"Created", time:"2026-06-24T08:00:00Z", note:"Referral initiated", by:"Doctor" },
      { status:"Pending", time:"2026-06-24T08:00:09Z", note:"Awaiting manual review — Karen ICU at 61% capacity", by:"System" },
    ],
  },
  {
    id:"REF-012", patientId:"PAT-006", patientName:"Fatuma Hassan",
    sourceHospital:"Gatundu Sub-County Hospital", sourceHospitalId:8,
    destHospital:"MP Shah Hospital",              destHospitalId:4,
    severity:65, priority:"Medium", status:"Rejected",
    autoAccepted:false, acceptedBy:null, overrideReason:"Vascular surgeon unavailable this week.",
    reason:"Diabetic foot requiring vascular surgery.",
    doctor:"Dr. Samuel Gitau", createdAt:"2026-06-23T16:00:00Z",
    timeline:[
      { status:"Created",  time:"2026-06-23T16:00:00Z", note:"Referral initiated", by:"Doctor" },
      { status:"Pending",  time:"2026-06-23T16:00:08Z", note:"Awaiting manual review", by:"System" },
      { status:"Rejected", time:"2026-06-23T16:45:00Z", note:"Vascular surgeon unavailable this week.", by:"Hospital Admin" },
    ],
  },
];

// ─────────────────────────────────────────
// IN-APP NOTIFICATIONS (replaces SMS)
// API INTEGRATION: replace with GET /api/notifications/
// ─────────────────────────────────────────
export const MOCK_NOTIFICATIONS = [
  { id:"NOT-001", type:"referral",   title:"New Referral Received",      message:"REF-001: James Mwangi referred from Ruiru SCH — auto-accepted.", read:false, createdAt:"2026-06-24T08:30:05Z", hospital_id:1 },
  { id:"NOT-002", type:"emergency",  title:"Emergency Referral",         message:"REF-004: Grace Njeri — critical burns. ICU bed allocated at KNH.", read:false, createdAt:"2026-06-24T07:00:06Z", hospital_id:1 },
  { id:"NOT-003", type:"blood",      title:"Blood Stock Low",            message:"O- units at Limuru SCH are critically low (0 units).",            read:false, createdAt:"2026-06-24T06:30:00Z", hospital_id:12 },
  { id:"NOT-004", type:"referral",   title:"Referral Rejected",          message:"REF-005: Samuel Otieno rejected by MP Shah — cath lab unavailable.", read:true, createdAt:"2026-06-23T11:20:00Z", hospital_id:4 },
  { id:"NOT-005", type:"system",     title:"New Hospital Registered",    message:"Limuru Sub-County Hospital added to the AfyaLink network.",        read:true, createdAt:"2026-06-22T09:00:00Z", hospital_id:null },
  { id:"NOT-006", type:"referral",   title:"Referral Completed",         message:"REF-003: Peter Kamau transfer to Nairobi Hospital completed.",      read:true, createdAt:"2026-06-23T17:00:00Z", hospital_id:2 },
];
