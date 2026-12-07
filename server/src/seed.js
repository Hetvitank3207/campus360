require('dotenv').config()
const mongoose = require('mongoose')
const { connectDB } = require('./config/db')
const {
  Booking,
  Complaint,
  Notification,
  Resource,
  User,
} = require('./models')

async function seed() {
  await connectDB()

  // Ensure all schema indexes exist in MongoDB
  await Promise.all([
    User.syncIndexes(),
    Complaint.syncIndexes(),
    Resource.syncIndexes(),
    Booking.syncIndexes(),
    Notification.syncIndexes(),
  ])

  await Promise.all([
    Notification.deleteMany({}),
    Booking.deleteMany({}),
    Complaint.deleteMany({}),
    Resource.deleteMany({}),
    User.deleteMany({}),
  ])

  const users = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'aarav.student@campus360.edu',
      password: 'Password123!',
      role: 'student',
      department: 'Computer Science',
      isActive: true,
    },
    {
      name: 'Priya Patel',
      email: 'priya.student@campus360.edu',
      password: 'Password123!',
      role: 'student',
      department: 'Electronics',
      isActive: true,
    },
    {
      name: 'Rohan Mehta',
      email: 'rohan.student@campus360.edu',
      password: 'Password123!',
      role: 'student',
      department: 'Mechanical',
      isActive: false,
    },
    {
      name: 'Dr. Kavita Rao',
      email: 'kavita.faculty@campus360.edu',
      password: 'Password123!',
      role: 'faculty',
      department: 'Computer Science',
      isActive: true,
    },
    {
      name: 'Prof. Vikram Joshi',
      email: 'vikram.faculty@campus360.edu',
      password: 'Password123!',
      role: 'faculty',
      department: 'Electronics',
      isActive: true,
    },
    {
      name: 'Neha Kulkarni',
      email: 'admin@campus360.edu',
      password: 'Password123!',
      role: 'admin',
      department: 'Campus Operations',
      isActive: true,
    },
  ])

  const [student1, student2, , faculty1, faculty2, admin1] = users

  const resources = await Resource.create([
    {
      name: 'AI & Cloud Computing Lab',
      type: 'Lab',
      location: 'CS Block, 2nd Floor',
      capacity: 45,
      availability: true,
      department: 'Computer Science',
    },
    {
      name: 'Epson 4K Laser Projector #3',
      type: 'Projector',
      location: 'AV Equipment Desk, Block A',
      capacity: 1,
      availability: true,
      department: 'Campus Operations',
    },
    {
      name: 'Smart Classroom 305',
      type: 'Classroom',
      location: 'Academic Block B, 3rd Floor',
      capacity: 70,
      availability: true,
      department: 'Computer Science',
    },
    {
      name: 'IoT & Robotics Hardware Kit',
      type: 'Equipment',
      location: 'Electronics Store, Block C',
      capacity: 10,
      availability: true,
      department: 'Electronics',
    },
    {
      name: 'Auditorium Conference Hall',
      type: 'Classroom',
      location: 'Central Admin Wing',
      capacity: 180,
      availability: false,
      department: 'Campus Operations',
    },
    {
      name: 'Digital Oscilloscope Rig #2',
      type: 'Equipment',
      location: 'Electronics Lab 104',
      capacity: 4,
      availability: true,
      department: 'Electronics',
    },
  ])

  const complaints = await Complaint.create([
    {
      ticketCode: 'CMP-1001',
      title: 'Projector flickering in Lecture Hall 204',
      description: 'HDMI input drops every 5 minutes during morning lectures.',
      category: 'Classroom',
      priority: 'High',
      status: 'In Progress',
      location: 'Academic Block B, Room 204',
      department: 'Computer Science',
      createdBy: student1._id,
      assignedStaffName: 'Meera Nair (AV Support)',
    },
    {
      ticketCode: 'CMP-1002',
      title: 'Wi-Fi dead zone on 3rd floor Library Wing',
      description: 'Students cannot connect to Campus-Secure SSID near study carrels 12-20.',
      category: 'Wi-Fi',
      priority: 'Critical',
      status: 'Assigned',
      location: 'Central Library, 3rd Floor',
      department: 'Computer Science',
      createdBy: student1._id,
      assignedStaffName: 'Ananya Verma (Network IT)',
    },
    {
      ticketCode: 'CMP-1003',
      title: 'Power socket sparking near Lab Bench 4',
      description: 'Main surge strip near workstation 4 tripped twice during embedded lab.',
      category: 'Electricity',
      priority: 'Critical',
      status: 'Open',
      location: 'Embedded Systems Lab, Block C',
      department: 'Electronics',
      createdBy: faculty2._id,
    },
    {
      ticketCode: 'CMP-1004',
      title: 'Sanitization needed in Seminar Room 102',
      description: 'Post-workshop cleanup and whiteboard maintenance needed.',
      category: 'Cleaning',
      priority: 'Medium',
      status: 'Resolved',
      location: 'Block A, Seminar Room 102',
      department: 'Computer Science',
      createdBy: faculty1._id,
      assignedStaffName: 'Suresh Patel (Facilities)',
    },
    {
      ticketCode: 'CMP-1005',
      title: 'AC unit leaking water in Robotics Studio',
      description: 'Condensation tray overflowing onto floor mat near entrance.',
      category: 'Classroom',
      priority: 'High',
      status: 'Open',
      location: 'Innovation Wing, Room 108',
      department: 'Electronics',
      createdBy: student2._id,
    },
    {
      ticketCode: 'CMP-1006',
      title: 'Corridor emergency lights dimmed in Hostel 2',
      description: 'Two backup LED fixtures on the second-floor corridor remain dim.',
      category: 'Electricity',
      priority: 'Low',
      status: 'Resolved',
      location: 'Hostel Block 2, Corridor B',
      department: 'Campus Operations',
      createdBy: student2._id,
      assignedStaffName: 'Rajesh Kumar (Electrical)',
    },
  ])

  const bookings = await Booking.create([
    {
      bookingCode: 'BKG-2001',
      resourceId: resources[0]._id,
      userId: student1._id,
      department: 'Computer Science',
      purpose: 'Final Year Capstone Model Training',
      startTime: new Date('2026-12-08T10:00:00Z'),
      endTime: new Date('2026-12-08T12:00:00Z'),
      status: 'Approved',
      reviewedBy: faculty1._id,
    },
    {
      bookingCode: 'BKG-2002',
      resourceId: resources[0]._id,
      userId: student2._id,
      department: 'Electronics',
      purpose: 'IEEE Hackathon Practice Session (Overlaps BKG-2001)',
      startTime: new Date('2026-12-08T11:00:00Z'),
      endTime: new Date('2026-12-08T13:00:00Z'),
      status: 'Pending',
    },
    {
      bookingCode: 'BKG-2003',
      resourceId: resources[1]._id,
      userId: faculty1._id,
      department: 'Computer Science',
      purpose: 'Guest Lecture on Distributed Systems',
      startTime: new Date('2026-12-09T14:00:00Z'),
      endTime: new Date('2026-12-09T16:00:00Z'),
      status: 'Approved',
      reviewedBy: admin1._id,
    },
    {
      bookingCode: 'BKG-2004',
      resourceId: resources[2]._id,
      userId: student1._id,
      department: 'Computer Science',
      purpose: 'Coding Club Peer Review Meetup',
      startTime: new Date('2026-12-10T16:00:00Z'),
      endTime: new Date('2026-12-10T18:00:00Z'),
      status: 'Pending',
    },
    {
      bookingCode: 'BKG-2005',
      resourceId: resources[3]._id,
      userId: student2._id,
      department: 'Electronics',
      purpose: 'Embedded Firmware Sensor Calibration',
      startTime: new Date('2026-12-11T09:00:00Z'),
      endTime: new Date('2026-12-11T11:30:00Z'),
      status: 'Approved',
      reviewedBy: faculty2._id,
    },
    {
      bookingCode: 'BKG-2006',
      resourceId: resources[5]._id,
      userId: student1._id,
      department: 'Computer Science',
      purpose: 'Hardware Signal Testing Workshop',
      startTime: new Date('2026-12-12T13:00:00Z'),
      endTime: new Date('2026-12-12T15:00:00Z'),
      status: 'Rejected',
      reviewedBy: admin1._id,
    },
  ])

  const notifications = await Notification.create([
    {
      userId: student1._id,
      type: 'complaint',
      message: 'Complaint CMP-1001 ("Projector flickering in Lecture Hall 204") status changed to In Progress.',
      isRead: false,
      metadata: { complaintId: complaints[0]._id },
    },
    {
      userId: student1._id,
      type: 'booking',
      message: 'Your booking BKG-2001 for AI & Cloud Computing Lab was Approved.',
      isRead: true,
      metadata: { bookingId: bookings[0]._id },
    },
    {
      userId: faculty1._id,
      type: 'booking',
      message: 'Booking BKG-2004 for Smart Classroom 305 by Aarav Sharma requires approval.',
      isRead: false,
      metadata: { bookingId: bookings[3]._id },
    },
    {
      userId: faculty1._id,
      type: 'booking',
      message: 'Booking BKG-2002 for AI & Cloud Computing Lab by Priya Patel requires approval.',
      isRead: false,
      metadata: { bookingId: bookings[1]._id },
    },
    {
      userId: admin1._id,
      type: 'complaint',
      message: 'New Critical complaint CMP-1003: "Power socket sparking near Lab Bench 4" reported by Prof. Vikram Joshi.',
      isRead: false,
      metadata: { complaintId: complaints[2]._id },
    },
    {
      userId: student2._id,
      type: 'booking',
      message: 'Your booking BKG-2005 for IoT & Robotics Hardware Kit was Approved.',
      isRead: false,
      metadata: { bookingId: bookings[4]._id },
    },
  ])

  console.log('Campus360 MongoDB seed completed:', {
    users: users.length,
    resources: resources.length,
    complaints: complaints.length,
    bookings: bookings.length,
    notifications: notifications.length,
  })
  console.log('Seeded user password: Password123!')
  await mongoose.disconnect()
}

seed().catch((err) => {
  console.error('Seed error:', err)
  process.exit(1)
})
