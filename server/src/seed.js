require('dotenv').config()
const mongoose = require('mongoose')
const { connectDB } = require('./src/config/db')
const {
  Booking,
  Complaint,
  Notification,
  Resource,
  User,
} = require('./src/models')

async function seed() {
  await connectDB()

  await Promise.all([
    Notification.deleteMany({}),
    Booking.deleteMany({}),
    Complaint.deleteMany({}),
    Resource.deleteMany({}),
    User.deleteMany({}),
  ])

  const [student, faculty, admin] = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'aarav.student@campus360.edu',
      password: 'Password123!',
      role: 'student',
      department: 'Computer Science',
    },
    {
      name: 'Dr. Kavita Rao',
      email: 'kavita.faculty@campus360.edu',
      password: 'Password123!',
      role: 'faculty',
      department: 'Computer Science',
    },
    {
      name: 'Neha Kulkarni',
      email: 'admin@campus360.edu',
      password: 'Password123!',
      role: 'admin',
      department: 'Campus Operations',
    },
  ])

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
  ])

  await Complaint.create([
    {
      ticketCode: 'CMP-1001',
      title: 'Projector flickering in Lecture Hall 204',
      description: 'HDMI input drops every 5 minutes during morning lectures.',
      category: 'Classroom',
      priority: 'High',
      status: 'In Progress',
      location: 'Academic Block B, Room 204',
      department: 'Computer Science',
      createdBy: student._id,
      assignedStaffName: 'Meera Nair (AV Support)',
    },
    {
      ticketCode: 'CMP-1002',
      title: 'Wi-Fi dead zone on 3rd floor Library Wing',
      description: 'Students cannot connect to Campus-Secure SSID.',
      category: 'Wi-Fi',
      priority: 'Critical',
      status: 'Assigned',
      location: 'Central Library, 3rd Floor',
      department: 'Computer Science',
      createdBy: student._id,
      assignedStaffName: 'Ananya Verma (Network IT)',
    },
  ])

  await Booking.create([
    {
      bookingCode: 'BKG-2001',
      resourceId: resources[0]._id,
      userId: student._id,
      department: 'Computer Science',
      purpose: 'Capstone Model Training',
      startTime: new Date('2026-12-08T10:00:00Z'),
      endTime: new Date('2026-12-08T12:00:00Z'),
      status: 'Approved',
      reviewedBy: faculty._id,
    },
  ])

  await Notification.create([
    {
      userId: student._id,
      type: 'complaint',
      message: 'Complaint CMP-1001 status changed to In Progress.',
      isRead: false,
    },
    {
      userId: admin._id,
      type: 'complaint',
      message: 'Critical complaint CMP-1002 reported in Central Library.',
      isRead: false,
    },
  ])

  console.log('Campus360 MongoDB seed completed.')
  console.log('Demo login password for seeded users: Password123!')
  await mongoose.disconnect()
}

seed().catch((err) => {
  console.error('Seed error:', err)
  process.exit(1)
})
