import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run demo seed with default 123456 accounts in production.");
    process.exit(1);
  }
  console.log("Seeding EduAssign database...");

  // 1. Create 6 core subjects
  const subjectsData = [
    {
      slug: "sat",
      name: "SAT",
      description:
        "Luyện thi SAT Reading, Writing & Language và các chuyên đề chuẩn hóa quốc tế.",
      isPublic: false,
      order: 1,
    },
    {
      slug: "ielts",
      name: "IELTS",
      description:
        "Luyện thi IELTS Academic & General: Reading, Listening, Writing, Speaking.",
      isPublic: false,
      order: 2,
    },
    {
      slug: "tieng-anh-co-ban",
      name: "Tiếng Anh cơ bản",
      description:
        "Xây dựng nền tảng ngữ pháp, phát âm và giao tiếp cốt lõi cho người mất gốc hoặc mới bắt đầu.",
      isPublic: false,
      order: 3,
    },
    {
      slug: "tieng-anh-cambridge",
      name: "Tiếng Anh Cambridge",
      description:
        "Chương trình Cambridge Starters, Movers, Flyers, KET, PET, FCE theo chuẩn quốc tế.",
      isPublic: false,
      order: 4,
    },
    {
      slug: "tieng-anh-hsg",
      name: "Tiếng Anh HSG",
      description:
        "Bồi dưỡng Học sinh giỏi các cấp: chuyên đề ngữ âm, từ vựng nâng cao, đọc hiểu và viết luận.",
      isPublic: false,
      order: 5,
    },
    {
      slug: "tu-vung-chung",
      name: "Từ vựng chung",
      description:
        "Kho từ vựng dùng chung, Flashcard ôn tập và bài kiểm tra từ vựng mở cho toàn bộ học sinh.",
      isPublic: true,
      order: 6,
    },
  ];

  const subjects: Record<string, { id: string; slug: string }> = {};
  for (const s of subjectsData) {
    const sub = await prisma.subject.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        description: s.description,
        isPublic: s.isPublic,
        order: s.order,
      },
      create: s,
    });
    subjects[s.slug] = sub;
  }

  // 2. Create users (1 Teacher, 2 Students)
  const passwordHash = await bcrypt.hash("123456", 10);

  const teacher = await prisma.user.upsert({
    where: { email: "teacher@eduassign.local" },
    update: {},
    create: {
      name: "Cô Minh Anh (Giáo viên)",
      email: "teacher@eduassign.local",
      passwordHash,
      role: "TEACHER",
    },
  });

  const studentIelts = await prisma.user.upsert({
    where: { email: "student.ielts@eduassign.local" },
    update: {},
    create: {
      name: "Nguyễn Gia Bảo",
      email: "student.ielts@eduassign.local",
      passwordHash,
      role: "STUDENT",
    },
  });

  const studentSat = await prisma.user.upsert({
    where: { email: "student.sat@eduassign.local" },
    update: {},
    create: {
      name: "Trần Khánh Linh",
      email: "student.sat@eduassign.local",
      passwordHash,
      role: "STUDENT",
    },
  });

  // 3. Assign subjects to students
  await prisma.studentSubject.upsert({
    where: {
      studentId_subjectId: {
        studentId: studentIelts.id,
        subjectId: subjects["ielts"].id,
      },
    },
    update: {},
    create: {
      studentId: studentIelts.id,
      subjectId: subjects["ielts"].id,
    },
  });

  await prisma.studentSubject.upsert({
    where: {
      studentId_subjectId: {
        studentId: studentSat.id,
        subjectId: subjects["sat"].id,
      },
    },
    update: {},
    create: {
      studentId: studentSat.id,
      subjectId: subjects["sat"].id,
    },
  });

  // 4. Create sample courses if none exist yet
  const existingCourses = await prisma.course.count();
  if (existingCourses === 0) {
    // IELTS Course
    const ieltsCourse = await prisma.course.create({
      data: {
        subjectId: subjects["ielts"].id,
        title: "IELTS Reading Intensive (Target 7.0+)",
        description:
          "Chiến thuật Skimming, Scanning, xử lý True/False/Not Given và Matching Headings.",
        order: 1,
        createdById: teacher.id,
      },
    });

    await prisma.material.create({
      data: {
        courseId: ieltsCourse.id,
        title: "Cẩm nang xử lý dạng bài True / False / Not Given",
        description: "Tài liệu tóm tắt quy tắc phân biệt False và Not Given kèm ví dụ.",
        content:
          "1. Đọc kỹ câu hỏi và gạch chân từ khóa (danh từ riêng, số liệu, trạng từ chỉ tần suất).\n2. Tìm đoạn chứa thông tin trong bài đọc.\n3. FALSE khi thông tin bài đọc trái ngược hoàn toàn với câu hỏi.\n4. NOT GIVEN khi bài đọc không đề cập hoặc không đủ dữ kiện kết luận.",
        createdById: teacher.id,
      },
    });

    const now = new Date();
    const openAt = new Date(now.getTime() - 24 * 60 * 60 * 1000); // opened yesterday
    const closeAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // closes in 30 days

    const ieltsTest = await prisma.test.create({
      data: {
        courseId: ieltsCourse.id,
        title: "Mini Test 01: Reading Passage & Academic Vocabulary",
        description:
          "Bài kiểm tra đánh giá kỹ năng đọc hiểu đoạn văn ngắn và từ vựng học thuật.",
        durationMinutes: 15,
        openAt,
        closeAt,
        maxTabSwitches: 3,
        allowRetake: true,
        shuffleQuestions: false,
        shuffleOptions: false,
        reviewPolicy: "IMMEDIATE",
        createdById: teacher.id,
      },
    });

    const group1 = await prisma.questionGroup.create({
      data: {
        testId: ieltsTest.id,
        order: 1,
        title: "Reading Passage: Urban Green Spaces",
        passageText:
          "In recent decades, urban planners have increasingly recognized the importance of integrating green spaces into densely populated cities. Beyond their aesthetic appeal, parks and tree-lined avenues significantly reduce the urban heat island effect by shading surfaces and releasing moisture through evapotranspiration. Furthermore, studies show that residents living within a ten-minute walk of a public park report lower stress levels and higher rates of daily physical activity.",
      },
    });

    await prisma.question.createMany({
      data: [
        {
          testId: ieltsTest.id,
          groupId: group1.id,
          order: 1,
          type: "MULTIPLE_CHOICE",
          prompt: "According to the passage, how do green spaces help lower city temperatures?",
          optionsJson: JSON.stringify([
            "By reflecting sunlight with artificial roofs",
            "By shading surfaces and releasing moisture",
            "By blocking wind currents between tall buildings",
            "By replacing all public roads with grass",
          ]),
          correctAnswer: "1",
          points: 1,
          explanation:
            "Đoạn văn nêu rõ: 'reduce the urban heat island effect by shading surfaces and releasing moisture through evapotranspiration.'",
        },
        {
          testId: ieltsTest.id,
          groupId: group1.id,
          order: 2,
          type: "MULTIPLE_CHOICE",
          prompt:
            "People who live within a ten-minute walk of a public park tend to experience:",
          optionsJson: JSON.stringify([
            "Higher noise pollution",
            "Increased traffic congestion",
            "Lower stress levels and more physical activity",
            "Higher housing maintenance costs",
          ]),
          correctAnswer: "2",
          points: 1,
          explanation:
            "Câu cuối đoạn văn viết: 'residents living within a ten-minute walk of a public park report lower stress levels and higher rates of daily physical activity.'",
        },
        {
          testId: ieltsTest.id,
          groupId: null,
          order: 3,
          type: "FILL_BLANK",
          prompt:
            "Complete the sentence with ONE word from the passage: Parks improve both the visual beauty and the mental health of _______.",
          optionsJson: null,
          correctAnswer: "residents|citizens",
          points: 1,
          explanation:
            "Từ dùng trong đoạn văn là 'residents' (cư dân).",
        },
      ],
    });

    // SAT Course
    const satCourse = await prisma.course.create({
      data: {
        subjectId: subjects["sat"].id,
        title: "Digital SAT Reading & Writing Foundation",
        description: "Luyện tập Craft & Structure, Information & Ideas, Standard English Conventions.",
        order: 1,
        createdById: teacher.id,
      },
    });

    await prisma.material.create({
      data: {
        courseId: satCourse.id,
        title: "Quy tắc dấu câu trong Digital SAT Writing",
        description: "Tổng hợp cách dùng Semicolon, Colon, Em-dash và Comma splice.",
        content:
          "- Dấu chấm phẩy (;) nối 2 mệnh đề độc lập.\n- Dấu hai chấm (:) đứng sau một mệnh đề hoàn chỉnh để giải thích hoặc liệt kê.\n- Tránh lỗi Comma Splice (dùng mỗi dấu phẩy nối 2 câu độc lập).",
        createdById: teacher.id,
      },
    });

    // Shared Vocabulary Course (Từ vựng chung)
    const vocabCourse = await prisma.course.create({
      data: {
        subjectId: subjects["tu-vung-chung"].id,
        title: "50 Từ vựng Academic cốt lõi (Mọi học sinh)",
        description: "Bộ từ vựng học thuật thiết yếu dùng cho cả SAT, IELTS và HSG.",
        order: 1,
        createdById: teacher.id,
      },
    });

    await prisma.flashcard.createMany({
      data: [
        {
          courseId: vocabCourse.id,
          word: "Ubiquitous",
          phonetic: "/juːˈbɪk.wɪ.təs/",
          meaning: "Có mặt ở khắp mọi nơi, phổ biến rộng rãi",
          example: "Smartphones have become ubiquitous in modern classrooms.",
          order: 1,
        },
        {
          courseId: vocabCourse.id,
          word: "Mitigate",
          phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
          meaning: "Làm dịu bớt, giảm nhẹ mức độ nghiêm trọng",
          example: "Planting trees helps mitigate the effects of air pollution.",
          order: 2,
        },
        {
          courseId: vocabCourse.id,
          word: "Ephemeral",
          phonetic: "/ɪˈfem.ər.əl/",
          meaning: "Ngắn ngủi, phù du, chỉ tồn tại trong thời gian ngắn",
          example: "Fame on social media is often ephemeral.",
          order: 3,
        },
        {
          courseId: vocabCourse.id,
          word: "Pragmatic",
          phonetic: "/præɡˈmæt.ɪk/",
          meaning: "Thực tế, thực dụng (giải quyết vấn đề theo hướng khả thi)",
          example: "We need a pragmatic approach to finish the project on time.",
          order: 4,
        },
      ],
    });

    const vocabTest = await prisma.test.create({
      data: {
        courseId: vocabCourse.id,
        title: "Kiểm tra nhanh Từ vựng Academic #1",
        description: "Bài test từ vựng dùng chung cho tất cả học sinh.",
        durationMinutes: 10,
        openAt,
        closeAt,
        maxTabSwitches: 3,
        allowRetake: true,
        shuffleQuestions: true,
        shuffleOptions: true,
        reviewPolicy: "IMMEDIATE",
        createdById: teacher.id,
      },
    });

    await prisma.question.createMany({
      data: [
        {
          testId: vocabTest.id,
          order: 1,
          type: "MULTIPLE_CHOICE",
          prompt: "Which word means 'present, appearing, or found everywhere'?",
          optionsJson: JSON.stringify([
            "Ephemeral",
            "Ubiquitous",
            "Reluctant",
            "Obsolete",
          ]),
          correctAnswer: "1",
          points: 1,
          explanation: "'Ubiquitous' có nghĩa là có mặt ở khắp mọi nơi.",
        },
        {
          testId: vocabTest.id,
          order: 2,
          type: "MULTIPLE_CHOICE",
          prompt: "To 'mitigate' a problem means to:",
          optionsJson: JSON.stringify([
            "Make it less severe or painful",
            "Ignore it completely",
            "Make it worse",
            "Celebrate it",
          ]),
          correctAnswer: "0",
          points: 1,
          explanation: "'Mitigate' có nghĩa là giảm nhẹ, làm dịu bớt.",
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
