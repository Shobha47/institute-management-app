// controllers/studentController.ts
import { Request, Response } from "express";
import path from "path";
import { logActivity } from "../utils/activityLogger";

export async function addStudentController(req: Request, res: Response) {
  const {
    id,
    name,
    contact,
    email,
    courseId,
    batchId,
    residentialAddress,
    permenantAddress,
    idProofType,
    idProofNumber,
    admissionDate,
    feeAmount, // 💵 New
    paymentType, // e.g., 'ONE_TIME' or 'INSTALLMENT'
    religion,
    fatherName,
    motherName,
    dob,
    gender,
    parentsContact,
    installmentTypeId,
  } = req.body;

  console.log("Student data in addAdmission Controller", req.body);

  if (
    !name ||
    !contact ||
    !email ||
    !idProofType ||
    !idProofNumber ||
    !id ||
    !residentialAddress ||
    !permenantAddress ||
    !feeAmount ||
    !paymentType ||
    !religion ||
    !fatherName ||
    !motherName ||
    !parentsContact ||
    !admissionDate ||
    !courseId ||
    !fatherName ||
    !dob ||
    !gender ||
    !batchId ||
    !installmentTypeId
  ) {
    return res
      .status(400)
      .json({ error: "Missing required student information" });
  }

  if (!feeAmount || !paymentType) {
    return res
      .status(400)
      .json({ error: "Fee amount and payment type are required" });
  }

  try {
    const tenantPrisma = req.tenantPrisma;
    const user = req.user;

    if (!tenantPrisma || !user || typeof user === "string") {
      return res.status(401).json({ error: "Unauthorized request" });
    }

    const clientAdmin = await tenantPrisma.clientAdmin.findUnique({
      where: { email: user.email },
    });

    if (!clientAdmin) {
      return res.status(404).json({ error: "Client admin not found" });
    }

    const clientAdminId = clientAdmin.id;

    // ✅ get uploaded file info
    // const photoFile = req.file;
    // let photoUrl: string | null = null;

    // if (photoFile) {
    //   const photoUrl = `/uploads/students/${photoFile.filename}`;
    //   console.log("Photo URL:", photoUrl);
    //   // Save the URL or path in the database
    // }

    const photoFile = req.file;
    let photoUrl: string | null = null;

    if (photoFile) {
      photoUrl = `/uploads/students/${photoFile.filename}`;
      console.log("Photo URL:", photoUrl);
    }

    // 🔍 1. Check if course with the given name exists
    // ✅ Validate Course, Batch & Faculty
    const courseExists = await tenantPrisma.course.findUnique({
      where: { id: Number(courseId) },
    });
    if (!courseExists)
      return res.status(404).json({ error: "Course does not exist" });

    const batchExists = await tenantPrisma.batch.findUnique({
      where: { id: Number(batchId) },
    });
    if (!batchExists)
      return res.status(404).json({ error: "Batch does not exist" });

    // 🧩 2. Ensure BatchCourse relation exists
    let batchCourse = await tenantPrisma.batchCourse.findFirst({
      where: {
        batchId: Number(batchId),
        courseId: Number(courseId),
      },
    });

    if (!batchCourse) {
      batchCourse = await tenantPrisma.batchCourse.create({
        data: {
          batchId: Number(batchId),
          courseId: Number(courseId),
        },
      });
      console.log("✅ Created BatchCourse relation dynamically");
    }

    // 🎓 3. Generate unique student code
    const lastStudent = await tenantPrisma.student.findFirst({
      orderBy: { id: "desc" },
      select: { studentCode: true, serialNumber: true },
    });

    let studentCode = "SD001";
    let serialNumber = 1;

    if (lastStudent?.studentCode) {
      const num = parseInt(lastStudent.studentCode.slice(2)) + 1;
      studentCode = `SD${num.toString().padStart(3, "0")}`;
    }

    if (lastStudent?.serialNumber) {
      serialNumber = lastStudent.serialNumber + 1;
    }

    const parsedDOB = new Date(dob.split("/").reverse().join("-"));

    // 👤 4. Create student
    // 👤 4. Create student
    // ✅ Create Student Record
    const student = await tenantPrisma.student.create({
      data: {
        serialNumber,
        studentCode,
        fullName: name,
        contact: contact,
        email,
        residentialAddress,
        permenantAddress,
        idProofType,
        idProofNumber,
        admissionDate: new Date(admissionDate),
        religion,
        fatherName,
        motherName,
        parentsContact,
        dob,
        photoUrl, // ✅ store file path
        gender,
        clientAdminId,
      },
    });

    // 🧮 Calculate endDate from course duration
    const startDate = new Date(admissionDate);
    let endDate = new Date(startDate); // copy start date

    console.log("get endDate Befoe calcultion:", endDate);

    if (courseExists.durationWeeks && !isNaN(courseExists.durationWeeks)) {
      endDate.setDate(startDate.getDate() + courseExists.durationWeeks * 7);
    } else {
      console.warn(
        "⚠️ Course has no valid durationWeeks — using admissionDate as endDate"
      );
    }

    console.log("get endDate After calcultion:", endDate);

    const courseFeeStructure = await tenantPrisma.courseFeeStructure.findUnique(
      {
        where: {
          id: Number(courseId),
        },
        include: {
          installments: {
            where: {
              id: Number(installmentTypeId),
            },
          },
        },
      }
    );

    console.log(
      "GET CPURSE FEE STURCURE FOR STUDENT INPORTANT:",
      courseFeeStructure
    );

    if (!courseFeeStructure) {
      return res
        .status(402)
        .json({ message: "Course Fee Structure not Found!" });
    }

    let installmentCount = null;

    if (paymentType === "INSTALLMENT") {
      installmentCount = courseFeeStructure.installments[0]?.number || null;
    }

    // 🔗 5. Attach student to course
    const studentCourse = await tenantPrisma.studentCourse.create({
      data: {
        studentId: student.id,
        courseId: Number(courseId),
        batchId: Number(batchId),
        studentCode: student.studentCode,
        startDate: new Date(admissionDate),
        endDate: endDate,
        status: "ACTIVE",
        clientAdminId,
      },
    });

    // 💰 6. Create FeeStructure
    const feeStructure = await tenantPrisma.feeStructure.create({
      data: {
        studentId: student.id,
        courseId: Number(courseId),
        totalAmount: parseFloat(feeAmount), // from req.body
        paymentType, // from req.body ('ONE_TIME' or 'INSTALLMENT')
        installmentTypeId: Number(installmentTypeId || null),
        installmentCount: installmentCount || null,
        clientAdminId,
      },
    });

    // 🗓️ Calculate due date = admission date + 21 days
    const dueDate = new Date(admissionDate);
    dueDate.setDate(dueDate.getDate() + 21);

    console.log("Get Due date for Payment", dueDate);

    // 💳 7. Create StudentFee
    const studentFee = await tenantPrisma.studentFee.create({
      data: {
        studentId: student.id,
        courseId: Number(courseId),
        dueDate: dueDate,
        amountDue: feeStructure.totalAmount,
        amountPaid: 0,
        paymentMode: "CASH",
        receiptNo: `RCP${Date.now()}`,
        paymentStatus: "PENDING",
        clientAdminId,
      },
    });

    // 🖥️ 8. Allocate PC in Lab Time Slot
    // 🖥️ Allocate PC if batch has lab time slot
    // 🧩 Inside addStudentController, replace allocation section with:
    if (batchExists.labTimeSlotId) {
      await tenantPrisma.$transaction(async (tx) => {
        // 🧠 Step 1: Get the timeslot + its lab + current allocations
        const labTimeSlot = await tx.labTimeSlot.findUnique({
          where: { id: batchExists.labTimeSlotId },
          include: { allocations: true, lab: true },
        });

        if (!labTimeSlot) throw new Error("Lab time slot not found");

        const totalPCs = labTimeSlot.lab.totalPCs; // from the Lab model
        const usedPCs = labTimeSlot.allocations.length;
        const freePCs = labTimeSlot.availablePCs; // how many PCs are left unallocated

        console.log(
          "💻 Lab PCs — Total:",
          totalPCs,
          "Used:",
          usedPCs,
          "Free:",
          freePCs
        );

        // 🧩 Safety check
        if (freePCs <= 0 || usedPCs >= totalPCs) {
          throw new Error("No free PCs available in this lab time slot");
        }

        // 💻 Step 2: Allocate one PC
        await tx.labAllocation.create({
          data: {
            labTimeSlotId: labTimeSlot.id,
            studentId: student.id,
            pcNumber: usedPCs + 1, // next available PC number
            clientAdminId,
          },
        });

        // 🔁 Step 3: Update availablePCs count (decrement by 1)
        await tx.labTimeSlot.update({
          where: { id: labTimeSlot.id },
          data: {
            availablePCs: { decrement: 1 },
          },
        });
      });
    }

    // 🔄 Update enquiry (if exists)
    if (id) {
      await tenantPrisma.enquiry.update({
        where: { id: id },
        data: {
          studentId: student.id,
          isConverted: true,
        },
      });
    }

    // ✅ Log the creation
    await logActivity({
      clientAdminId,
      entity: "Student",
      entityId: student.id.toString(),
      action: "CREATE",
      message: `New student admitted: ${student.fullName}`,
      dbUrl: user.dbUrl,
    });

    console.log("✅ Student admission created successfully.");

    const getAllStudent = await tenantPrisma.student.findMany();

    console.log("✅ Student, course and fee created successfully.");

    return res.status(201).json({
      message: "Student admission created successfully",
      student,
      studentCourse,
      studentFee,
      getAllStudent,
    });
  } catch (err) {
    console.error("❌ Error creating student:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// export async function addStudentController(req: Request, res: Response) {
//   const { id, name, contact, course, email } = req.body;

//   if (!id || !name || !contact || !course || !email) {
//     return res.status(400).json({ error: 'Missing tenant id or student details' });
//   }

//   console.log("Student data", id, name, contact, course, email);

//   console.log("Student data in addAdmission Controller", req.body);

//   try {
//     // 1. Use values injected by middleware
//     const tenantPrisma = req.tenantPrisma;
//     const user = req.user;

//     console.log("Get tenant user from middlerware", user);

//     if (!tenantPrisma || !user || typeof user === 'string') {
//       return res.status(401).json({ error: 'Unauthorized request' });
//     }

//     // For Role Base Validation
//     // if (!user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
//     //   return res.status(403).json({ error: 'Forbidden: insufficient role' });
//     // }

//     const email = user.email;

//     // 2. Get client admin (we assume there's only one per tenant for now)
//     const clientAdmin = await tenantPrisma.clientAdmin.findUnique({ where: { email: email } });
//     if (!clientAdmin) {
//       return res.status(404).json({ error: 'Client admin not found' });
//     }

//     // 3. Create student under that admin

//     console.log("Student Created Successfully");

//     return res.status(201).json({ message: 'Student created successfully' });
//   } catch (err) {
//     console.error('Error creating student:', err);
//     return res.status(500).json({ error: 'Internal server error' });
//   }
// }

export async function getStudentController(req: Request, res: Response) {
  try {
    // 1. Use values injected by middleware
    const tenantPrisma = req.tenantPrisma;
    const user = req.user;
    const tenant = req.tenantInfo;

    console.log("Get tenant user in getEnquiryController", user);

    console.log("Get tenant Info in getEnquiryController", tenant);

    if (!tenantPrisma || !user || typeof user === "string") {
      return res.status(401).json({ error: "Unauthorized request" });
    }

    const email = user.email;

    // 2. Get client admin (we assume there's only one per tenant for now)
    const clientAdmin = await tenantPrisma.clientAdmin.findUnique({
      where: { email: email },
    });
    if (!clientAdmin) {
      return res.status(404).json({ error: "Client admin not found" });
    }

    console.log("get ClientAdmin in getEnquiryController:", clientAdmin);

    // 2. Get client admin (we assume there's only one per tenant for now)
    const allClientAdmin = await tenantPrisma.clientAdmin.findMany();
    if (!allClientAdmin) {
      return res.status(404).json({ error: "Client admin not found" });
    }

    console.log("get allClientAdmin in getEnquiryController:", allClientAdmin);

    // 2.1 ✅ Extract query params
    const {
      page,
      limit,
      search,
      sortField, // default sort by created date
      sortOrder, // default descending
    } = req.query;

    console.log("get ALl Params:", sortField, sortOrder);

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // ✅ Build search filter
    const where: any = {};
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { studentCode: { contains: search, mode: "insensitive" } },
        { contact: { contains: search, mode: "insensitive" } },
        // Add more searchable fields as needed
      ];
    }

    // 3. Create student under that admin
    // const enquiry = await tenantPrisma.enquiry.findMany({
    // });

    // ✅ Fetch paginated, sorted, and filtered enquiries
    const student = await tenantPrisma.student.findMany({
      where,
      orderBy: {
        [sortField as string]: sortOrder === "asc" ? "asc" : "desc",
      },
      // orderBy:
      // sortField && sortField !== "leadStatus"
      //   ? { [sortField as string]: sortOrder === "asc" ? "asc" : "desc" }
      //   : undefined,
      skip,
      take: limitNum,
      include: {
        labAllocations: true,
        studentCourses: true,
      },
    });

    // ✅ Total count (for frontend pagination)
    //const totalPages = await tenantPrisma.student.count({ where });

    const totalCount = await tenantPrisma.student.count({ where });
    const totalPages = Math.ceil(totalCount / limitNum);

    console.log(
      "Students Fetched Successfully",
      student,
      totalCount,
      totalPages,
      pageNum,
      limitNum
    );

    return res.status(200).json({
      message: "Students fetched successfully",
      student,
      totalPages,
      page: pageNum,
      limit: limitNum,
    });

    //return res.status(201).json({ message: 'Enquiry Fetched successfully', enquiry });
  } catch (err) {
    console.error("Error Fetched Enquiry:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// export async function getStudentController(req: Request, res: Response) {

//   try {
//     // 1. Use values injected by middleware
//     const tenantPrisma = req.tenantPrisma;
//     const user = req.user;

//     console.log("Get tenant user from middlerware", user);

//     if (!tenantPrisma || !user || typeof user === 'string') {
//       return res.status(401).json({ error: 'Unauthorized request' });
//     }

//     const email = user.email;

//     // 2. Get client admin (we assume there's only one per tenant for now)
//     const clientAdmin = await tenantPrisma.clientAdmin.findUnique({ where: { email: email } });
//     if (!clientAdmin) {
//       return res.status(404).json({ error: 'Client admin not found' });
//     }

//     // 3. Create student under that admin
//     const student = await tenantPrisma.student.findMany({
//     });

//     console.log("Student Fetched Successfully", student);

//     return res.status(201).json({ message: 'Student Fetched successfully', student });
//   } catch (err) {
//     console.error('Error Fetched student:', err);
//     return res.status(500).json({ error: 'Internal server error' });
//   }
// }

// Student data in addAdmission Controller {
//   name: 'demo',
//   email: 'demo@gmail.com',
//   contact: '+919898989898',
//   course: 'Java',
//   idProofType: 'aadhar card',
//   idProofNumber: '9876543210',
//   admissionDate: '2025-10-07T14:14',
//   feeAmount: '10000',
//   paymentType: 'INSTALLMENT',
//   gender: 'Female',
//   residentialAddress: 'ggegtrthbrhbygnjhygfynjmnkhgtfrdesfghbyn',
//   permenantAddress: 'thumnmyumjhyumyujmyumyuyhttgfdrsfgrthynjmhgtf',
//   parentsContact: '9898989898',
//   fatherName: 'demo',
//   motherName: 'demo',
//   dob: '00-00-0000',
//   religion: 'Hindu',
//   profilePicture: {
//     path: './tanjiro-kamado-3840x2160-22691.jpg',
//     relativePath: './tanjiro-kamado-3840x2160-22691.jpg'
//   }
// }

export async function getStudentCourseController(req: Request, res: Response) {
  const { id } = req.params;

  console.log("Get Stiudent Id in GetStudentCourseControlle:", id);

  try {
    // 1. Use values injected by middleware
    const tenantPrisma = req.tenantPrisma;
    const user = req.user;
    const tenant = req.tenantInfo;

    console.log("Get tenant user in getEnquiryController", user);

    console.log("Get tenant Info in getEnquiryController", tenant);

    if (!tenantPrisma || !user || typeof user === "string") {
      return res.status(401).json({ error: "Unauthorized request" });
    }

    const email = user.email;

    // 2. Get client admin (we assume there's only one per tenant for now)
    // const clientAdmin = await tenantPrisma.clientAdmin.findUnique({ where: { email: email } });
    // if (!clientAdmin) {
    //   return res.status(404).json({ error: 'Client admin not found' });
    // }

    // console.log("get ClientAdmin in getEnquiryController:", clientAdmin);

    // 2. Get client admin (we assume there's only one per tenant for now)
    const allClientAdmin = await tenantPrisma.clientAdmin.findMany();
    if (!allClientAdmin) {
      return res.status(404).json({ error: "Client admin not found" });
    }

    console.log("get allClientAdmin in getEnquiryController:", allClientAdmin);

    const studentCourses = await tenantPrisma.studentCourse.findMany({
      where: { studentId: parseInt(id) },
      include: {
        course: true,
      },
    });

    const detailedCourses = await Promise.all(
      studentCourses.map(async (sc) => {
        const feeStructure = await tenantPrisma.feeStructure.findUnique({
          where: {
            studentId_courseId: {
              studentId: sc.studentId,
              courseId: sc.courseId,
            },
          },
        });

        const feeRecords = await tenantPrisma.studentFee.findMany({
          where: {
            studentId: sc.studentId,
            courseId: sc.courseId,
          },
        });

        return {
          studentCourse: sc,
          feeStructure,
          feeRecords,
        };
      })
    );

    return res.status(200).json({
      message: "Students Course fetched successfully",
      detailedCourses,
    });

    //return res.status(201).json({ message: 'Enquiry Fetched successfully', enquiry });
  } catch (err) {
    console.error("Error Fetched Enquiry:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
