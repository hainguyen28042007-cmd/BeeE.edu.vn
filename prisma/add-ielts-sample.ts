import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const ieltsSubject = await prisma.subject.findUnique({
    where: { slug: "ielts" },
  });
  if (!ieltsSubject) {
    throw new Error("Không tìm thấy chuyên mục IELTS. Hãy chạy seed trước.");
  }

  const teacher = await prisma.user.findFirst({
    where: { role: "TEACHER" },
  });
  if (!teacher) {
    throw new Error("Không tìm thấy tài khoản Giáo viên.");
  }

  // Ensure course exists
  let course = await prisma.course.findFirst({
    where: {
      subjectId: ieltsSubject.id,
      title: "IELTS Academic Reading — Mock Test Series",
    },
  });

  if (!course) {
    course = await prisma.course.create({
      data: {
        subjectId: ieltsSubject.id,
        title: "IELTS Academic Reading — Mock Test Series",
        description:
          "Bộ đề thi thử IELTS Reading chuẩn Computer-Delivered (Split-screen, Highlight, Flag, Giải thích chi tiết).",
        order: 2,
        createdById: teacher.id,
      },
    });
  }

  const testTitle = "IELTS Reading Practice Test 01 (2 Passages • 8 Questions)";
  const existingTest = await prisma.test.findFirst({
    where: { courseId: course.id, title: testTitle },
  });

  if (existingTest) {
    console.log("Đề IELTS mẫu đã tồn tại:", existingTest.id);
    return;
  }

  const now = new Date();
  const openAt = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const closeAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const test = await prisma.test.create({
    data: {
      courseId: course.id,
      title: testTitle,
      description:
        "Đề thi thử gồm 2 bài đọc học thuật (True/False/Not Given, Trắc nghiệm, Điền từ). Hỗ trợ Highlight đoạn văn, Đánh dấu câu hỏi và Xem lại lỗi sai ngay sau khi nộp.",
      durationMinutes: 20,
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

  // Passage 1
  const passage1 = await prisma.questionGroup.create({
    data: {
      testId: test.id,
      order: 1,
      title: "Passage 1: The Rise of Vertical Farming",
      passageText: `As global urban populations continue to expand, traditional agriculture faces mounting pressure from soil degradation, unpredictable weather, and long-distance supply chains. Vertical farming—the practice of growing crops in vertically stacked layers inside controlled indoor environments—has emerged as a promising complement to conventional farming.

Using hydroponic or aeroponic systems, vertical farms deliver nutrient-rich water directly to plant roots without the need for soil. According to agricultural researchers, these closed-loop systems can reduce water consumption by up to 95 percent compared with open-field irrigation. Furthermore, because crops are grown indoors under precisely calibrated LED lighting, production can continue year-round regardless of droughts or frosts.

However, critics point out that vertical farming still faces significant economic hurdles. High electricity demand for artificial lighting and climate control drives up operational costs, making it currently most viable for fast-growing leafy greens and herbs rather than staple calorie crops like wheat or rice.`,
    },
  });

  // Passage 2
  const passage2 = await prisma.questionGroup.create({
    data: {
      testId: test.id,
      order: 2,
      title: "Passage 2: How Sleep Consolidates Memory",
      passageText: `For centuries, sleep was widely viewed as a passive state during which the brain simply shut down to rest. Modern neuroscience has overturned this assumption, revealing that the sleeping brain is remarkably active, particularly in sorting and strengthening newly acquired memories.

During deep slow-wave sleep, the hippocampus—a brain region crucial for short-term memory formation—replays neural patterns recorded during waking hours. This replay gradually transfers fragile memories to the neocortex for long-term storage. Meanwhile, rapid eye movement (REM) sleep appears to play a distinct role in linking unrelated ideas, which helps explain why people often wake up with fresh creative insights after a full night's rest.

Conversely, chronic sleep deprivation disrupts this consolidation pipeline. Even a single night of poor sleep can impair attention and reduce the brain's capacity to absorb new vocabulary or complex concepts the following day.`,
    },
  });

  await prisma.question.createMany({
    data: [
      {
        testId: test.id,
        groupId: passage1.id,
        order: 1,
        type: "MULTIPLE_CHOICE",
        prompt:
          "TRUE / FALSE / NOT GIVEN: Vertical farming completely replaces traditional open-field agriculture in all countries.",
        optionsJson: JSON.stringify(["TRUE", "FALSE", "NOT GIVEN", "Cannot be determined"]),
        correctAnswer: "1",
        points: 1,
        explanation:
          "Đoạn 1 gọi vertical farming là 'a promising complement to conventional farming' (bổ sung cho nông nghiệp truyền thống), không phải thay thế hoàn toàn -> FALSE.",
      },
      {
        testId: test.id,
        groupId: passage1.id,
        order: 2,
        type: "MULTIPLE_CHOICE",
        prompt:
          "How much water can closed-loop vertical farming systems save compared to open-field irrigation?",
        optionsJson: JSON.stringify([
          "Up to 50 percent",
          "Up to 75 percent",
          "Up to 95 percent",
          "100 percent",
        ]),
        correctAnswer: "2",
        points: 1,
        explanation:
          "Đoạn 2 nêu rõ: 'these closed-loop systems can reduce water consumption by up to 95 percent compared with open-field irrigation.'",
      },
      {
        testId: test.id,
        groupId: passage1.id,
        order: 3,
        type: "FILL_BLANK",
        prompt:
          "Complete the sentence with ONE WORD from Passage 1: Hydroponic and aeroponic systems grow plants without the need for _______.",
        optionsJson: null,
        correctAnswer: "soil",
        points: 1,
        explanation:
          "Đoạn 2 viết: 'deliver nutrient-rich water directly to plant roots without the need for soil.'",
      },
      {
        testId: test.id,
        groupId: passage1.id,
        order: 4,
        type: "MULTIPLE_CHOICE",
        prompt:
          "Why is vertical farming currently less suitable for staple crops like wheat or rice?",
        optionsJson: JSON.stringify([
          "LED lights damage grain seeds",
          "High electricity costs for lighting and climate control",
          "Leafy greens taste better indoors",
          "Consumers prefer imported rice",
        ]),
        correctAnswer: "1",
        points: 1,
        explanation:
          "Đoạn 3 nêu rõ: 'High electricity demand for artificial lighting and climate control drives up operational costs, making it currently most viable for fast-growing leafy greens...'",
      },
      {
        testId: test.id,
        groupId: passage2.id,
        order: 5,
        type: "MULTIPLE_CHOICE",
        prompt:
          "Which brain region replays neural patterns during deep slow-wave sleep?",
        optionsJson: JSON.stringify([
          "The cerebellum",
          "The hippocampus",
          "The brainstem",
          "The amygdala",
        ]),
        correctAnswer: "1",
        points: 1,
        explanation:
          "Đoạn 2 Passage 2: 'During deep slow-wave sleep, the hippocampus... replays neural patterns recorded during waking hours.'",
      },
      {
        testId: test.id,
        groupId: passage2.id,
        order: 6,
        type: "MULTIPLE_CHOICE",
        prompt:
          "What is REM sleep particularly associated with according to Passage 2?",
        optionsJson: JSON.stringify([
          "Lowering body temperature",
          "Connecting unrelated ideas for creativity",
          "Erasing short-term memories",
          "Increasing muscle strength",
        ]),
        correctAnswer: "1",
        points: 1,
        explanation:
          "Đoạn 2 Passage 2: 'REM sleep appears to play a distinct role in linking unrelated ideas... fresh creative insights.'",
      },
      {
        testId: test.id,
        groupId: passage2.id,
        order: 7,
        type: "FILL_BLANK",
        prompt:
          "Complete with ONE WORD from Passage 2: Fragile memories are transferred to the _______ for long-term storage.",
        optionsJson: null,
        correctAnswer: "neocortex",
        points: 1,
        explanation:
          "Đoạn 2 Passage 2: 'transfers fragile memories to the neocortex for long-term storage.'",
      },
      {
        testId: test.id,
        groupId: passage2.id,
        order: 8,
        type: "MULTIPLE_CHOICE",
        prompt:
          "TRUE / FALSE / NOT GIVEN: Only several weeks of sleep deprivation can affect a student's ability to learn new vocabulary.",
        optionsJson: JSON.stringify(["TRUE", "FALSE", "NOT GIVEN", "Cannot be determined"]),
        correctAnswer: "1",
        points: 1,
        explanation:
          "Đoạn cuối viết: 'Even a single night of poor sleep can impair attention and reduce the brain's capacity to absorb new vocabulary' -> Chỉ 1 đêm thiếu ngủ đã ảnh hưởng, nên 'Only several weeks' là FALSE.",
      },
    ],
  });

  console.log("Đã thêm đề IELTS mẫu thành công! Test ID:", test.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
