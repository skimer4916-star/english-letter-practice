/*
  영문 서신 연습 사이트 데이터 (시험판)
  ------------------------------------------------------------
  사이트에 나오는 서신 유형, 문단 자리, 바꿔 쓸 표현, 상황, 카드는 모두 이 파일 하나에 있습니다.
  기출 답안이나 수업 정리를 넣을 때는 아래 규칙대로 항목만 추가하면 됩니다.

  0) 화면에 보이는 유형: on: false 인 유형은 꺼 둔 것(데이터는 그대로). 새 서신을 배우면 on: false 를 지우면 켜집니다.
     cardFor: 특정 유형에서만 쓰는 카드. 그 유형이 꺼져 있으면 카드도 숨김.
  1) 서신 유형(types)
     - slots: 문단 자리 순서. 이 순서가 채점하는 '구조'입니다.
       key: 자리 이름(영문), label: 화면에 보이는 이름
       options: 그 자리에 써도 정답으로 보는 문장들. {event}처럼 중괄호는 상황마다 바뀌는 값.
       req: false 이면 안 써도 감점 없음(쓰면 채점에 들어감)
       unsure: true 이면 출처에 그대로 나온 문장이 아니라 일반 문장이라는 표시
     - 공통 자리(받는 사람, 첨부, 도움 제안, 맺음 인사, 서명)는 COMMON에서 가져옵니다.
     - fullBlock: true 이면 수업의 풀 블록 형식. layout은 [앞 자리, 뒤 자리, 빈 줄 수] 줄 띄움 검사,
       after는 모범 서신을 보여 줄 때 그 자리 뒤에 비우는 줄 수(기본 1).
  2) 상황(scenarios): 단계 익히기는 고른 상황(기본 첫 번째), 실전은 그 유형의 상황 중 하나를 무작위로 씁니다.
     facts: 공식 자료로 확인한 사실, made: 지어낸(창작) 부분, src: 확인한 자료 이름 — 상황 화면에 그대로 보여 줍니다.
     선생님 규칙: Please·Kindly·Feel free로 시작하는 명령형은 쓰지 않고 We would ~ 로 씁니다.
     ko: 한국어 상황 설명, v: 중괄호 값. name이 없으면 Dear Sir or Madam, / Yours faithfully, 로 채점합니다.
     encl이 있으면 첨부 문장이 필수 자리가 됩니다.
  3) 카드(cards): [분류, 한국어 뜻, 영어 정답, 활용·문법, 예문]
     정답이 여러 개면 " / "로 나눕니다. ___ 는 입력하지 않아도 됩니다.
  4) 문법 카드(grammar): [문제, 정답들(배열), 설명]
*/
window.LETTER_DATA = (function () {
  const COMMON = {
    salNamed: { key: "sal", label: "받는 사람", options: ["Dear {name},"] },
    salUnknown: { key: "sal", label: "받는 사람", options: ["Dear Sir or Madam,"] },
    encl: { key: "encl", label: "첨부", options: ["We are pleased to enclose {encl}.", "I am enclosing {encl}.", "Enclosed you will find {encl}."] },
    help: { key: "help", label: "도움 제안", options: ["We would be glad to help if you need further assistance.", "Should you have any questions, we would be happy to help."] },
    closeNamed: { key: "close", label: "맺음 인사", options: ["Yours sincerely,", "Sincerely,", "Sincerely yours,"] },
    closeUnknown: { key: "close", label: "맺음 인사", options: ["Yours faithfully,", "Yours truly,"] },
    sign: { key: "sign", label: "서명", options: ["{sender}\n{title}\n{org}"] },
    enclB: { key: "encl", label: "첨부", after: 0, options: ["Enclosure: {encl}"] }
  };

  // 서명 기본값(설정 화면에서 바꿀 수 있음)
  const SIGN = { sender: "Minji Park", title: "Manager", org: "ABC Convention", tel: "02-123-4567", email: "mpark@example.com" };

  const types = [
    {
      id: "invite", on: false, name: "초청 서신", desc: "연사·VIP·참가자 초청",
      slots: [
        "SAL",
        { key: "purpose", label: "쓰는 목적", options: ["We would like to invite you to be a {role} at {event}.", "We would like to invite you to {event}.", "I am writing to inform you that {event} will be held at {venue}."] },
        { key: "details", label: "상세 내용", options: ["The event will take place {when} at {venue}.", "{Event} will be held at {venue} {when}."] },
        { key: "reply", label: "회신 요청", options: ["We would be grateful if you could confirm your availability by {deadline}.", "I would be grateful if you could reply by {deadline}."] },
        "ENCL", "HELP",
        { key: "thanks", label: "감사", options: ["Thank you for considering this opportunity.", "Thank you for your consideration."] },
        "CLOSE", "SIGN"
      ],
      scenarios: [
        { ko: "국제회의 기획사 담당자로서, 2027년 5월 12일부터 14일까지 서울 코엑스(COEX)에서 열리는 2027 Asia MICE Forum의 기조연설자(keynote speaker)로 Dr. Lee를 초청하는 서신을 쓰세요. 2027년 4월 15일까지 참석 가능 여부를 알려 달라고 하고, 행사 프로그램(the conference program)을 동봉하세요.",
          v: { name: "Dr. Lee", role: "keynote speaker", event: "the 2027 Asia MICE Forum", Event: "The 2027 Asia MICE Forum", when: "from May 12 to 14, 2027", venue: "COEX in Seoul", deadline: "April 15, 2027", encl: "the conference program" } },
        { ko: "2027년 9월 8일부터 9일까지 부산 벡스코(BEXCO)에서 열리는 2027 Busan Travel Seminar의 연사(speaker)로 Ms. Garcia를 초청하는 서신을 쓰세요. 2027년 7월 30일까지 회신을 부탁하고, 등록 신청서(a registration form)를 동봉하세요.",
          v: { name: "Ms. Garcia", role: "speaker", event: "the 2027 Busan Travel Seminar", Event: "The 2027 Busan Travel Seminar", when: "from September 8 to 9, 2027", venue: "BEXCO in Busan", deadline: "July 30, 2027", encl: "a registration form" } }
      ]
    },
    {
      id: "quote", name: "견적 요청 서신", desc: "식음료·호텔에 견적 요청 (12월 18일 수업 형식)",
      fullBlock: true,
      // 풀 블록 줄 띄움 검사: a 다음에 빈 줄 n개, 그다음 b (수업 정리 기준)
      layout: [["sender", "date", 2], ["date", "sal", 2], ["sal", "subject", 1], ["subject", "courtesy", 1], ["thanks", "close", 2], ["close", "sign", 2]],
      slots: [
        { key: "sender", label: "발신자", after: 2, options: ["{eventFull} Committee", "{eventFull} Organizing Committee"] },
        { key: "date", label: "날짜", after: 2, options: ["{letterDate}", "{letterDateLong}"] },
        { key: "sal", label: "받는 사람", after: 1, options: ["Dear {recipient},", "To Whom It May Concern,", "Dear Sir or Madam,"] },
        { key: "subject", label: "제목", after: 1, options: ["SUBJECT: Request for Quotation – {subj}"] },
        { key: "courtesy", label: "첫인사", options: ["We deeply appreciate your department's hard work and wish you continued success.", "We hope this letter finds you well.", "We would like to extend our warmest greetings to you."] },
        { key: "purpose", label: "행사 안내", options: ["We are pleased to inform you that {event} will be held from {start} to {end}, at {venueName} in {city}, {country}.", "I am writing to inform you that {event} will be held from {start} to {end}, at {venueName} in {city}, {country}."] },
        { key: "aim", label: "행사 목적", options: ["This {mtg} aims to {aim1} and {aim2}."] },
        { key: "request", label: "요청", after: 0, options: ["We would be grateful if you could provide the following {services}:", "We would appreciate it if you could provide the following {services}:", "We kindly request a quotation for the following {services}:"] },
        { key: "dhead", label: "세부사항 제목", after: 0, options: ["Details of Request"] },
        { key: "dEvent", label: "세부: 행사", after: 0, options: ["Event: {fbEvent}"] },
        { key: "dTime", label: "세부: 일시", after: 0, options: ["Date & Time: {fbTime}"] },
        { key: "dVenue", label: "세부: 장소", after: 0, options: ["Venue: {fbVenue}"] },
        { key: "dPax", label: "세부: 참가 인원", after: 0, options: ["Number of Participants: {pax} pax (including {vip} VIPs)"] },
        { key: "dStyle", label: "세부: 형식", after: 0, options: ["Style: {style}"] },
        { key: "dQty", label: "세부: 수량", after: 0, options: ["Quantity: {qty} servings"] },
        { key: "dBudget", label: "세부: 예산", after: 0, options: ["Budget: KRW {budget} per person"] },
        { key: "dMenu", label: "세부: 제안 메뉴", after: 0, options: ["Proposed Menu:\n{menu}"] },
        { key: "dReply", label: "세부: 회신 기한", after: 0, options: ["Reply Deadline: {deadline}"] },
        { key: "dContact", label: "세부: 담당자", options: ["Contact Person: {sender}, {title}, {org} / Tel: {tel} / E-mail: {email}"] },
        { key: "send", label: "회신 안내", options: ["We would appreciate it if you could send the quotation to {sender} at {email} by {deadline}.", "We would be grateful if you could send the quotation to the contact person above by {deadline}.", "We would appreciate it if you could send us the quotation by {deadline}."] },
        { key: "offer", label: "도움 제안", options: ["We would be happy to answer any questions you may have.", "Should you have any questions, we would be happy to help.", "If you need further information, we would be glad to help."] },
        { key: "thanks", label: "마지막 인사", after: 2, options: ["We would like to thank you once again for your kind cooperation.", "Thank you for your kind cooperation.", "Thank you for your time and consideration."] },
        { key: "close", label: "맺음말", after: 2, options: ["Kind regards,", "With the highest regards,", "Respectfully yours,", "With warmest regards,", "With kindest regards,", "With best regards,", "Best regards,", "Warm regards,", "Sincerely yours,", "Sincerely,"] },
        { key: "sign", label: "서명", after: 1, options: ["(Signature) ______________ Name: {sender}\n{signRole}, {eventFull} Committee"] },
        "ENCLB"
      ],
      scenarios: [
        { ko: "APEC 2025 정상회의 기간에 열리는 언론인 환영 오찬을 맡은 PCO로서, 경주화백컨벤션센터(HICO) 식음료 담당 부서(F&B part)에 견적 요청 서신을 쓰세요. 서신 날짜는 2025년 7월 31일(식음료 견적은 행사 3개월 전). 정상회의(APEC 2025 Korea Economic Leaders' Meeting)는 2025년 10월 31일부터 11월 1일까지 대한민국 경주 HICO에서 열리며, 아시아·태평양 지역의 경제 협력을 강화하고(strengthen economic cooperation in the Asia-Pacific region) 지속 가능한 성장을 이끄는 것(promote sustainable growth)이 목적입니다. 요청: 언론인 환영 오찬(Media Welcome Luncheon), 2025년 10월 31일 금요일 12:00–14:00, Banquet Hall, 500명(VIP 30명 포함), 양식 3코스 착석식(Western 3-course, seated lunch), 520인분, 1인당 70,000원. 제안 메뉴: Pumpkin soup, Grilled beef tenderloin, Gyeongju bread with fresh fruit, 음료 Omija tea. 2025년 8월 14일까지 회신 요청(2주 안). 첨부는 없습니다.",
          facts: "행사 이름, 정상회의 날짜(2025년 10월 31일~11월 1일), 장소(경주화백컨벤션센터 HICO)",
          made: "언론인 환영 오찬, 서신 날짜, 행사 목적 문장, 연회장 이름, 인원, 형식, 예산, 메뉴, 회신 기한",
          src: ["APEC 공식 누리집 보도자료: APEC 정상회의 주간 2025년 10월 27일~11월 1일, 경주", "코리아타임스 2025년 10월 26일 기사: 정상회의는 HICO에서 10월 31일~11월 1일"],
          v: { eventFull: "APEC 2025 Korea", letterDate: "Jul. 31, 2025", letterDateLong: "July 31, 2025", recipient: "F&B part at HICO", venueName: "HICO", subj: "F&B", event: "the APEC 2025 Korea Economic Leaders' Meeting", start: "October 31", end: "November 1, 2025", city: "Gyeongju", country: "Republic of Korea", mtg: "meeting", aim1: "strengthen economic cooperation in the Asia-Pacific region", aim2: "promote sustainable growth", services: "food and beverage services", fbEvent: "Media Welcome Luncheon", fbTime: "Friday, October 31, 2025, 12:00–14:00", fbVenue: "Banquet Hall", pax: "500", vip: "30", style: "Western 3-course, seated lunch", qty: "520", budget: "70,000", menu: "Pumpkin soup\nGrilled beef tenderloin\nGyeongju bread with fresh fruit\nBeverage: Omija tea", deadline: "Aug. 14, 2025", signRole: "PCO" } },
        { ko: "2026 화천산천어축제의 해외 여행사 초청 행사를 맡은 PCO로서, 출장 뷔페 업체 한마음 케이터링(Hanmaeum Catering)의 영업팀(Sales Team)에 견적 요청 서신을 쓰세요. 서신 날짜는 2025년 10월 10일(행사 3개월 전). 축제(2026 Hwacheon Sancheoneo Ice Festival)는 2026년 1월 10일부터 2월 1일까지 대한민국 화천 화천천 일원(the Hwacheoncheon Stream area)에서 열리며, 강원도 겨울 관광을 알리고(promote winter tourism in Gangwon-do) 지역 경제를 살리는 것(boost the local economy)이 목적입니다. 요청: 해외 여행사 초청 오찬(Lunch for Overseas Travel Agents), 2026년 1월 17일 토요일 12:00–13:30, Festival Guest Tent, 120명(VIP 10명 포함), 한식 뷔페(Korean buffet), 130인분, 1인당 30,000원. 제안 메뉴: Grilled sancheoneo (cherry salmon), Tteokguk (rice cake soup), Japchae, Kimchi pancake, 음료 Sikhye. 제목은 Catering, 서비스는 catering services로 씁니다. 2025년 10월 24일까지 회신 요청(2주 안). 첨부: 행사장 배치도(Site Map).",
          facts: "축제 이름, 기간(2026년 1월 10일~2월 1일, 23일간), 장소(강원 화천군 화천천 일원)",
          made: "해외 여행사 초청 오찬, 케이터링 업체 이름(한마음 케이터링은 지어낸 이름), 서신 날짜, 행사 목적 문장, 천막 이름, 인원, 형식, 예산, 메뉴, 회신 기한, 첨부",
          src: ["머니투데이방송(MTN) 2026년 1월 12일 기사: 2026 얼음나라 화천산천어축제 1월 10일 개막, 2월 1일까지 23일간 화천천 일원"],
          v: { eventFull: "2026 Hwacheon Sancheoneo Ice Festival", letterDate: "Oct. 10, 2025", letterDateLong: "October 10, 2025", recipient: "Sales Team at Hanmaeum Catering", venueName: "the Hwacheoncheon Stream area", subj: "Catering", event: "the 2026 Hwacheon Sancheoneo Ice Festival", start: "January 10", end: "February 1, 2026", city: "Hwacheon", country: "Republic of Korea", mtg: "festival", aim1: "promote winter tourism in Gangwon-do", aim2: "boost the local economy", services: "catering services", fbEvent: "Lunch for Overseas Travel Agents", fbTime: "Saturday, January 17, 2026, 12:00–13:30", fbVenue: "Festival Guest Tent", pax: "120", vip: "10", style: "Korean buffet", qty: "130", budget: "30,000", menu: "Grilled sancheoneo (cherry salmon)\nTteokguk (rice cake soup)\nJapchae\nKimchi pancake\nBeverage: Sikhye", deadline: "Oct. 24, 2025", signRole: "PCO", encl: "Site Map" } }
      ]
    },
    {
      id: "confirm", on: false, name: "예약·참가 확인 서신", desc: "등록·예약 확인",
      slots: [
        "SAL",
        { key: "purpose", label: "쓰는 목적", options: ["I am writing to confirm that your registration for {event} has been completed.", "With reference to your letter of {refdate}, I am writing to confirm your registration for {event}.", "Following our phone conversation, I am writing to confirm your registration for {event}."] },
        { key: "details", label: "상세 내용", unsure: true, options: ["We have reserved {rooms} for you from {stay}."] },
        "ENCL", "HELP",
        { key: "look", label: "답장 기대", options: ["We look forward to seeing you on {start}.", "We look forward to seeing you at {event}."] },
        "CLOSE", "SIGN"
      ],
      scenarios: [
        { ko: "행사 사무국 담당자로서, 참가자 Mr. Brown이 12월 10일(December 10)에 보낸 서신에 답해 2027 Global Convention Summit 등록이 끝났음을 확인하는 서신을 쓰세요. 2027년 3월 2일부터 5일까지 Ocean View Hotel 싱글룸 1실을 예약해 두었다고 알리고, 등록 확인서(your registration confirmation)를 동봉하세요. 행사는 2027년 3월 3일에 시작합니다.",
          v: { name: "Mr. Brown", event: "the 2027 Global Convention Summit", refdate: "December 10", rooms: "a single room at the Ocean View Hotel", stay: "March 2 to 5, 2027", start: "March 3, 2027", encl: "your registration confirmation" } },
        { ko: "참가자 Ms. Tanaka가 1월 8일(January 8)에 보낸 서신에 답해 2027 Jeju Eco Tourism Forum 등록이 끝났음을 확인하는 서신을 쓰세요. 2027년 4월 20일부터 23일까지 Seaside Hotel 더블룸 1실을 예약해 두었다고 알리고, 포럼 프로그램(the forum program)을 동봉하세요. 행사는 2027년 4월 21일에 시작합니다.",
          v: { name: "Ms. Tanaka", event: "the 2027 Jeju Eco Tourism Forum", refdate: "January 8", rooms: "a double room at the Seaside Hotel", stay: "April 20 to 23, 2027", start: "April 21, 2027", encl: "the forum program" } }
      ]
    },
    {
      id: "thanks", on: false, name: "감사 서신", desc: "행사 후 연사·후원사에게 감사",
      slots: [
        "SAL",
        { key: "purpose", label: "쓰는 목적", options: ["Thank you for taking the time to speak at {event}.", "Thank you for your support and help in making {event} a success.", "Thank you for taking the time to attend {event}."] },
        { key: "result", label: "행사 결과", unsure: true, options: ["More than {n} participants attended {event}.", "{Event} was attended by more than {n} participants."] },
        { key: "help", label: "도움 제안", req: false, options: ["We would be glad to help if you need further assistance.", "Should you have any questions, we would be happy to help."] },
        { key: "look", label: "답장 기대", options: ["We look forward to seeing you again.", "We look forward to working with you again."] },
        "CLOSE", "SIGN"
      ],
      scenarios: [
        { ko: "2026 Seoul Tourism Forum이 끝난 뒤, 연설을 해 준 Professor Smith에게 감사 서신을 쓰세요. 참가자는 500명이 넘었다고 알리고, 다시 만나기를 기대한다고 쓰세요.",
          v: { name: "Professor Smith", event: "the 2026 Seoul Tourism Forum", Event: "The 2026 Seoul Tourism Forum", n: "500" } },
        { ko: "2026 Korea Food Expo가 끝난 뒤, 행사를 후원해 준 Mr. Wilson에게 행사 성공에 도움을 준 데 감사하는 서신을 쓰세요. 참가자는 3,000명이 넘었다고 알리고, 다시 함께 일하기를 기대한다고 쓰세요.",
          v: { name: "Mr. Wilson", event: "the 2026 Korea Food Expo", Event: "The 2026 Korea Food Expo", n: "3,000" } }
      ]
    },
    {
      id: "coop", on: false, name: "협조 요청 서신", desc: "기관·업체에 협조 부탁",
      slots: [
        "SAL",
        { key: "purpose", label: "쓰는 목적", options: ["I am writing to ask for your support for {event}.", "I am writing to inquire whether you could support {event}."] },
        { key: "details", label: "상세 내용", options: ["The event will take place {when} at {venue}.", "{Event} will be held at {venue} {when}."] },
        { key: "request", label: "요청", options: ["I would be grateful if you could {req}.", "Could you possibly {req}?"] },
        "HELP",
        { key: "look", label: "답장 기대", options: ["We look forward to hearing from you at your earliest convenience.", "Thank you for your consideration."] },
        "CLOSE", "SIGN"
      ],
      scenarios: [
        { ko: "2027년 5월 12일부터 14일까지 서울 코엑스(COEX)에서 열리는 2027 Asia MICE Forum의 사무국 담당자로서, 지역 관광 기관(담당자 이름 모름)에 인천공항과 행사장을 오가는 셔틀버스(a shuttle bus service) 운영을 도와 달라고 요청하는 서신을 쓰세요.",
          v: { event: "the 2027 Asia MICE Forum", Event: "The 2027 Asia MICE Forum", when: "from May 12 to 14, 2027", venue: "COEX in Seoul", req: "provide a shuttle bus service between Incheon Airport and the venue" } },
        { ko: "2027년 11월 3일부터 6일까지 광주 김대중컨벤션센터(Kimdaejung Convention Center)에서 열리는 2027 Gwangju Design Fair의 담당자로서, 지역 대학(담당자 이름 모름)에 등록 데스크(registration desk)를 도울 자원봉사자(volunteers)를 보내 달라고 요청하는 서신을 쓰세요.",
          v: { event: "the 2027 Gwangju Design Fair", Event: "The 2027 Gwangju Design Fair", when: "from November 3 to 6, 2027", venue: "Kimdaejung Convention Center in Gwangju", req: "send volunteers to help at the registration desk" } }
      ]
    }
  ];

  // [분류, 한국어 뜻, 영어 정답, 활용·문법, 예문]
  const cards = [
    ["받는 사람·맺음", "○○님께 (이름을 알 때)", "Dear Mr. ___, / Dear Ms. ___,", "뒤에 성(last name). 맺음은 Yours sincerely,", "Dear Ms. Kim,"],
    ["받는 사람·맺음", "담당자님께 (이름을 모를 때)", "Dear Sir or Madam,", "맺음은 Yours faithfully,", "Dear Sir or Madam,"],
    ["받는 사람·맺음", "맺음 인사 (이름을 알 때, 영국식)", "Yours sincerely,", "Dear Mr./Ms. 이름 과 짝", "Yours sincerely,"],
    ["받는 사람·맺음", "맺음 인사 (이름을 모를 때, 영국식)", "Yours faithfully,", "Dear Sir or Madam, 과 짝", "Yours faithfully,"],
    ["받는 사람·맺음", "맺음 인사 (미국식, 한 단어)", "Sincerely,", "미국식", "Sincerely,"],
    ["쓰는 목적", "~을 알려 드리고자 씁니다", "I am writing to inform you that ___", "that 뒤에 완전한 문장", "I am writing to inform you that the conference will be held at COEX."],
    ["쓰는 목적", "~에 대해 문의하고자 씁니다", "I am writing to inquire about ___", "about 뒤에 명사. 영국식 철자 enquire", "I am writing to inquire about the availability of your meeting rooms."],
    ["쓰는 목적", "~을 확인해 드리고자 씁니다", "I am writing to confirm that ___", "that 뒤에 완전한 문장", "I am writing to confirm that we have reserved 50 rooms."],
    ["쓰는 목적", "~에 초청하고자 합니다", "We would like to invite you to ___", "to 뒤에 행사명 또는 동사원형(be a speaker)", "We would like to invite you to the 2027 Seoul Tourism Forum."],
    ["쓰는 목적", "~일자 서신과 관련하여", "With reference to your letter of ___,", "of 뒤에 날짜, 쉼표 찍고 본문", "With reference to your letter of 10 December, we are pleased to confirm your booking."],
    ["쓰는 목적", "통화에 이어서", "Following our phone conversation,", "뒤에 쉼표 찍고 본문", "Following our phone conversation, I am sending you the program."],
    ["쓰는 목적", "~에 대한 견적을 요청하고자 씁니다", "I am writing to request a quotation for ___", "for 뒤에 명사", "I am writing to request a quotation for meeting facilities."],
    ["쓰는 목적", "~에 대한 지원을 부탁드리고자 씁니다", "I am writing to ask for your support for ___", "for 뒤에 행사명", "I am writing to ask for your support for the 2027 Asia MICE Forum."],
    ["쓰는 목적", "~에 대해 사과드리고자 씁니다", "I am writing to apologize for ___", "for 뒤에 명사 또는 -ing. 영국식 apologise", "I am writing to apologize for the change in the schedule."],
    ["요청", "~해 주시면 감사하겠습니다", "I would be grateful if you could ___", "could 뒤에 동사원형", "I would be grateful if you could send us a quotation."],
    ["요청", "~해 주실 수 있을까요?", "Could you possibly ___?", "동사원형 + 물음표", "Could you possibly arrange a shuttle bus from the airport?"],
    ["요청", "~에 관한 자세한 정보를 주시면 감사하겠습니다", "I would appreciate further information on ___", "on 뒤에 명사", "I would appreciate further information on your group rates."],
    ["요청", "~까지 참석 가능 여부를 알려 주시면 감사하겠습니다", "We would be grateful if you could confirm your availability by ___.", "by 뒤에 마감 날짜", "We would be grateful if you could confirm your availability by January 15, 2027."],
    ["감사", "검토해 주셔서 감사합니다", "Thank you for your consideration.", "문장 그대로", "Thank you for your consideration."],
    ["감사", "(시간을 내어) ~해 주셔서 감사합니다", "Thank you for taking the time to ___", "to 뒤에 동사원형", "Thank you for taking the time to speak at the forum."],
    ["감사", "이번 제안을 검토해 주셔서 감사합니다", "Thank you for considering this opportunity.", "초청·제안 서신 끝에", "Thank you for considering this opportunity."],
    ["감사", "~의 성공에 도움을 주셔서 감사합니다", "Thank you for your support and help in making ___ a success.", "making + 행사명 + a success", "Thank you for your support and help in making the expo a success."],
    ["첨부", "~을 동봉합니다 (We로 시작)", "We are pleased to enclose ___.", "enclose 뒤에 첨부물. 선생님 규칙: Please로 시작하지 않기", "We are pleased to enclose the conference program."],
    ["첨부", "~을 동봉합니다 (진행형, I로 시작)", "I am enclosing ___.", "진행형 + 명사", "I am enclosing a registration form."],
    ["첨부", "동봉한 ~을 보시면 됩니다 (Enclosed로 시작)", "Enclosed you will find ___.", "뒤에 명사", "Enclosed you will find a map of the venue."],
    ["맺음말", "더 도와드릴 일이 있으면 기꺼이 돕겠습니다", "We would be glad to help if you need further assistance.", "선생님 규칙: Please do not hesitate 대신 We would ~", "We would be glad to help if you need further assistance."],
    ["맺음말", "궁금한 점이 있으시면 기꺼이 돕겠습니다", "Should you have any questions, we would be happy to help.", "선생님 규칙: Feel free to contact us 대신 We would ~", "Should you have any questions, we would be happy to help."],
    ["맺음말", "편하실 때 빨리 답장 주시기를 기다리겠습니다", "We look forward to hearing from you at your earliest convenience.", "look forward to + -ing", "We look forward to hearing from you at your earliest convenience."],
    ["맺음말", "~일에 뵙기를 기다리겠습니다", "We look forward to seeing you on ___.", "on 뒤에 날짜", "We look forward to seeing you on March 3, 2027."],
    ["맺음말", "다시 뵙기를 기다리겠습니다", "We look forward to seeing you again.", "감사 서신 끝에", "We look forward to seeing you again."],
    ["맺음말", "다시 함께 일하기를 기다리겠습니다", "We look forward to working with you again.", "감사 서신 끝에", "We look forward to working with you again."],

    ["수업: 견적 요청", "제목: 견적 요청 – 식음료", "SUBJECT: Request for Quotation – F&B", "줄표(–) 대신 콜론도 가능", "SUBJECT: Request for Quotation – F&B"],
    ["수업: 견적 요청", "관계자에게 (받는 사람·부서를 모를 때 Dear 줄 대신)", "To Whom It May Concern", "끝에 콜론이나 쉼표", "To Whom It May Concern,"],
    ["수업: 견적 요청", "귀 부서의 노고에 깊이 감사드리며 지속적인 발전을 기원합니다", "We deeply appreciate your department's hard work and wish you continued success.", "본문 첫 문장 (고정)", "We deeply appreciate your department's hard work and wish you continued success."],
    ["수업: 견적 요청", "~가 ~부터 ~까지 ~(도시), ~(나라)의 ~에서 열리게 되었음을 알려 드리게 되어 기쁩니다", "We are pleased to inform you that ___ will be held from ___ to ___, at ___ in ___, ___.", "from 날짜 to 날짜, at 장소 in 도시, 나라", "We are pleased to inform you that the meeting will be held from October 31 to November 1, 2025, at HICO in Gyeongju, Republic of Korea."],
    ["수업: 견적 요청", "이번 회의는 ~와 ~를 목표로 합니다", "This meeting aims to ___ and ___.", "aims to + 동사원형", "This meeting aims to strengthen economic cooperation in the Asia-Pacific region and promote sustainable growth."],
    ["수업: 견적 요청", "다음과 같은 ~를 제공해 주시면 감사하겠습니다 (끝에 콜론)", "We would be grateful if you could provide the following ___:", "끝에 콜론(:) 뒤 세부사항", "We would be grateful if you could provide the following food and beverage services:"],
    ["수업: 견적 요청", "요청 세부사항 (목록 제목)", "Details of Request", "그 아래 개조식 목록", "Details of Request"],
    ["수업: 견적 요청", "참가 인원 (VIP 포함)", "Number of Participants: ___ pax (including ___ VIPs)", "pax = 명", "Number of Participants: 500 pax (including 30 VIPs)"],
    ["수업: 견적 요청", "수량 (인분)", "Quantity: ___ servings", "servings = 인분", "Quantity: 520 servings"],
    ["수업: 견적 요청", "1인당 예산 (원화)", "Budget: KRW ___ per person", "KRW 뒤에 금액", "Budget: KRW 70,000 per person"],
    ["수업: 견적 요청", "회신 기한 (목록 항목)", "Reply Deadline: ___", "뒤에 날짜만. 선생님 규칙: Please reply by 쓰지 않기", "Reply Deadline: Aug. 14, 2025"],
    ["수업: 견적 요청", "담당자 (목록 항목 이름)", "Contact Person:", "이름, 직급, 회사 / Tel: / E-mail:", "Contact Person: Minji Park, Manager, ABC Convention / Tel: 02-123-4567"],
    ["수업: 견적 요청", "궁금하신 점에 기꺼이 답변드리겠습니다", "We would be happy to answer any questions you may have.", "선생님 규칙: 뒤의 Please feel free to contact me. 는 빼기", "We would be happy to answer any questions you may have."],
    ["수업: 견적 요청", "다시 한번 협조에 감사드립니다", "We would like to thank you once again for your kind cooperation.", "마지막 인사 문장, 다음은 2줄 뛰고 맺음말", "We would like to thank you once again for your kind cooperation."],
    ["수업: 견적 요청", "첨부 (서신 맨 아래, 있을 때만)", "Enclosure:", "여러 개면 Enclosures (2):", "Enclosure: Site Map"],
    ["맺음말 10가지", "최고의 경의를 담아 (매우 격식 있는 공문)", "With the highest regards,", "가장 격식", "With the highest regards,"],
    ["맺음말 10가지", "존경을 담아 (직급이 높은 상대)", "Respectfully yours,", "", "Respectfully yours,"],
    ["맺음말 10가지", "가장 따뜻한 안부를 담아", "With warmest regards,", "정중하면서 따뜻하게", "With warmest regards,"],
    ["맺음말 10가지", "가장 친절한 안부를 담아", "With kindest regards,", "정중하면서 부드럽게", "With kindest regards,"],
    ["맺음말 10가지", "안부를 전하며 (With로 시작, 공문에 무난)", "With best regards,", "", "With best regards,"],
    ["맺음말 10가지", "안부를 전하며 (가장 많이 씀, 두 단어)", "Best regards,", "", "Best regards,"],
    ["맺음말 10가지", "따뜻한 안부를 전하며 (수업 서신에 쓴 것)", "Kind regards,", "무난, 조금 부드러움", "Kind regards,"],
    ["맺음말 10가지", "따뜻한 마음을 담아 (연락을 주고받은 사이)", "Warm regards,", "", "Warm regards,"],
    ["맺음말 10가지", "진심을 담아 (공문 기본, 두 단어)", "Sincerely yours,", "", "Sincerely yours,"],

    ["동사", "개최하다", "hold", "hold – held – held. 서신에서는 will be held", "The forum will be held at COEX."],
    ["동사", "열리다 (수동태 없음)", "take place", "take – took – taken", "The event will take place on May 12."],
    ["동사", "참석하다 (전치사 없이)", "attend", "attend + 행사. 명사 attendance, attendee", "We hope you will attend the opening ceremony."],
    ["동사", "참가하다 (in과 함께)", "participate in", "명사 participation, participant", "300 delegates will participate in the conference."],
    ["동사", "등록하다 (for와 함께)", "register for", "명사 registration", "We would appreciate it if you could register for the seminar by June 1."],
    ["동사", "예약하다", "reserve / book", "명사 reservation, booking", "We would like to book 20 single rooms."],
    ["동사", "마련하다, 준비하다", "arrange", "명사 arrangement", "Could you possibly arrange airport transfers?"],
    ["동사", "제공하다", "provide", "provide A with B / provide B for A", "The hotel will provide AV equipment."],
    ["동사", "확인하다", "confirm", "명사 confirmation", "We would be grateful if you could confirm the number of participants."],
    ["동사", "취소하다", "cancel", "canceled(미국식) / cancelled(영국식). 명사 cancellation", "We regret that we must cancel the reservation."],
    ["행사 종류", "회의, 학술대회", "conference", "hold a conference", "the 2027 International Tourism Conference"],
    ["행사 종류", "회의 (일반)", "meeting", "명사", "the annual meeting"],
    ["행사 종류", "세미나", "seminar", "명사", "a one-day seminar on MICE marketing"],
    ["행사 종류", "워크숍", "workshop", "명사", "a hands-on workshop"],
    ["행사 종류", "포럼", "forum", "명사", "the Seoul Global Forum"],
    ["행사 종류", "전시회", "exhibition", "동사 exhibit, 사람 exhibitor", "an exhibition of tourism products"],
    ["행사 종류", "식 (개회식·폐회식의 식)", "ceremony", "opening / closing ceremony", "the opening ceremony"],
    ["행사 종류", "리셉션, 환영 연회", "reception", "welcome reception", "a welcome reception on Day 1"],
    ["행사 종류", "만찬 연회", "banquet", "farewell banquet", "a farewell banquet"],
    ["사람", "참가자", "participant", "participate의 명사", "approximately 30 participants"],
    ["사람", "참석자", "attendee", "attend의 명사", "all attendees"],
    ["사람", "(회의) 대표 참가자", "delegate", "명사", "500 delegates from 20 countries"],
    ["사람", "연사", "speaker", "keynote speaker 기조연설자", "invite you as a keynote speaker"],
    ["사람", "기조연설자", "keynote speaker", "명사", "invite you as a keynote speaker"],
    ["사람", "손님", "guest", "VIP guest", "distinguished guests"],
    ["사람", "주최자", "organizer", "영국식 organiser", "the organizer of the event"],
    ["사람", "참가 업체 (전시)", "exhibitor", "exhibit의 명사", "100 exhibitors"],
    ["사람", "후원사", "sponsor", "명사·동사", "our official sponsor"],
    ["장소", "행사장", "venue", "명사", "the venue of the conference"],
    ["장소", "회의실", "meeting room", "명사", "a meeting room for 30 people"],
    ["장소", "연회장", "ballroom", "명사", "the Grand Ballroom"],
    ["장소", "분과 회의실", "breakout room", "명사", "three breakout rooms"],
    ["장소", "등록 데스크", "registration desk", "명사", "at the registration desk"],
    ["장소", "부스", "booth", "영국식은 stand도 씀", "an exhibition booth"],
    ["장소", "극장식 배치 (의자만 줄지어)", "theater style", "가장 많이 앉음", "a room in theater style for 200"],
    ["장소", "강의식 배치 (책상과 의자)", "classroom style", "명사", "classroom style for 80"],
    ["장소", "원탁 배치 (식사용)", "banquet style", "원탁 하나에 약 8명", "banquet style for 120"],
    ["장소", "U자형 배치", "U-shape", "소규모 토론용", "a U-shape setup for 20"],
    ["장소", "회의 탁자형 배치", "boardroom style", "큰 탁자 하나에 둘러앉음", "boardroom style for 12"],
    ["일정", "날짜", "date", "명사", "the date of the event"],
    ["일정", "일정", "schedule", "be scheduled for", "The forum is scheduled for May 12."],
    ["일정", "프로그램, 일정표 (미국식)", "program", "영국식 programme", "We are pleased to enclose the program."],
    ["일정", "의제, 순서", "agenda", "명사", "the meeting agenda"],
    ["일정", "세션", "session", "opening session", "the afternoon session"],
    ["일정", "기조연설", "keynote speech", "deliver a keynote speech", "deliver a keynote speech"],
    ["일정", "마감일", "deadline", "the deadline for ~", "the deadline for registration"],
    ["일정", "~부터 ~까지", "from ___ to ___", "기간 표현", "from May 12 to 14, 2027"],
    ["숙박", "숙박", "accommodation", "영국식은 셀 수 없음", "accommodation for 30 participants"],
    ["숙박", "1인실", "single room", "명사", "single and double rooms"],
    ["숙박", "2인실", "double room", "명사", "single and double rooms"],
    ["숙박", "침대 두 개 객실", "twin room", "명사", "10 twin rooms"],
    ["숙박", "박 (3박의 박)", "night", "for ___ nights", "for 3 nights"],
    ["숙박", "입실 (명사)", "check-in", "동사는 check in", "check-in on May 11"],
    ["숙박", "퇴실 (명사)", "check-out", "동사는 check out", "check-out on May 14"],
    ["숙박", "단체 객실 블록", "room block", "명사", "a room block of 50 rooms"],
    ["숙박", "단체 요금", "group rate", "명사", "your group rate"],
    ["숙박", "단체 객실 반환 마감일", "cut-off date", "명사", "the cut-off date is April 10"],
    ["숙박", "조식 포함", "breakfast included", "inclusive of breakfast", "rooms with breakfast included"],
    ["수송", "수송, 교통 (미국식)", "transportation", "영국식 transport", "transportation to the venue"],
    ["수송", "셔틀버스", "shuttle bus", "명사", "a shuttle bus between the hotel and the venue"],
    ["수송", "공항 이동", "airport transfer", "transfer 이동", "airport transfers for VIP guests"],
    ["수송", "마중, 픽업 (명사)", "pick-up", "동사는 pick up", "airport pick-up service"],
    ["수송", "주차", "parking", "명사", "free parking for participants"],
    ["식음료", "식음료 (풀어 쓴 말)", "food and beverage", "줄여서 F&B", "F&B arrangements"],
    ["식음료", "휴식 다과", "coffee break", "refreshments 다과", "two coffee breaks a day"],
    ["식음료", "다과", "refreshments", "복수형", "light refreshments"],
    ["식음료", "점심", "lunch", "명사", "lunch for 30 participants"],
    ["식음료", "뷔페", "buffet", "명사", "a buffet lunch"],
    ["식음료", "식이 제한 사항", "dietary requirements", "vegetarian 채식, halal 할랄", "We would appreciate it if you could let us know of any dietary requirements."],
    ["비용·계약", "견적서", "quotation", "동사 quote", "send us a quotation"],
    ["비용·계약", "요금, 가격", "rate / price", "per person 1인당", "the rate per person"],
    ["비용·계약", "계약금, 보증금", "deposit", "명사", "a deposit of 30%"],
    ["비용·계약", "청구서", "invoice", "명사", "We would appreciate it if you could send us the invoice."],
    ["비용·계약", "지불", "payment", "pay – paid – paid", "payment by bank transfer"],
    ["비용·계약", "취소 (명사)", "cancellation", "cancel의 명사", "the cancellation policy"],
    ["비용·계약", "무료의", "complimentary", "형용사", "complimentary Wi-Fi"],
    ["비용·계약", "음향·영상 장비", "AV equipment", "명사", "a projector and AV equipment"],
    ["비용·계약", "최종 인원 보장", "guarantee", "명사", "the final guarantee 48 hours before"]
  ];

  // [문제, 정답들, 설명]
  const grammar = [
    ["We look forward to ___ from you. (hear)", ["hearing"], "look forward to 뒤에는 -ing"],
    ["I would be grateful if you could ___ us a quotation. (send)", ["send"], "could 뒤에는 동사원형"],
    ["The meeting starts ___ 9:00 a.m.", ["at"], "시각은 at"],
    ["The forum opens ___ Friday.", ["on"], "요일·날짜는 on"],
    ["The exhibition will be held ___ December.", ["in"], "월·연도·계절은 in"],
    ["We would appreciate it if you could reply ___ January 15. (~까지)", ["by"], "마감은 by"],
    ["The conference will be held ___ COEX ___ Seoul. (두 단어를 띄어서)", ["at in"], "건물·행사장은 at, 도시·나라는 in"],
    ["The conference will ___ at COEX. (hold, 행사가 주어)", ["be held"], "행사가 주어면 수동태 be held"],
    ["300 delegates will participate ___ the conference.", ["in"], "participate in"],
    ["We would appreciate it if you could register ___ the seminar.", ["for"], "register for"],
    ["Dear Sir or Madam, ... (영국식 맺음 인사)", ["yours faithfully"], "이름을 모르면 faithfully"],
    ["Dear Ms. Kim, ... (영국식 맺음 인사)", ["yours sincerely"], "이름을 알면 sincerely"],
    ["2027년 3월 3일 (미국식 날짜)", ["march 3 2027"], "월 일, 연도 (일 뒤 쉼표)"],
    ["The event will ___ place on May 12. (take, 미래)", ["take"], "take place는 수동태 없음"]
  ];

  // 출처(수업 정리·단어장·암기법 문서의 출처를 이름만 옮김)
  const sources = {
    class: [
      "영문 서신 정리 (풀 블록 형식), 2026년 12월 18일 수업: 견적 요청 서신 전문, 줄 띄움 규칙, 서명·이니셜·첨부, 맺음말 10가지",
      "반 연습 답안 2개(식음료 영문연습, 등록 서신 작성): 선생님 틀과 반 친구 8명의 서신, 수업 메모",
      "기출 영문서신 A22·A52: 제7차 UNWTO 세계도시관광총회 사전등록자 안내 서신"
    ],
    words: [
      "Perfect Your English, Standard phrases used in formal letters",
      "English at Home, Writing a business letter",
      "Grammar Monster, Yours sincerely, Yours faithfully, and Yours truly",
      "MemberClicks, Crafting the perfect guest speaker invitation letter",
      "UNFPA Malaysia, Request for Quotation (실제 견적 요청서)",
      "Cornell University, Room setup diagrams",
      "Social Tables, Hotel terms dictionary · IEEE Events, Glossary of Terms",
      "Oxford Learner's Dictionaries, look forward to",
      "British Council, 날짜 표기 · 시간 전치사"
    ],
    method: [
      "Karpicke · Roediger (2008), Science: 떠올려 보는 연습이 다시 읽기보다 오래 남음",
      "Adesope 외 (2017), 연습 시험 메타분석 118편: g 0.51, 시험과 같은 형식일 때 더 큼",
      "Rowland (2014), 시험 효과 메타분석: 피드백이 있을 때 효과가 더 큼",
      "Cepeda 외 (2006), 분산 연습 메타분석: 나눠서 공부할 때 오래 감",
      "Carpenter 외 (2012): 간격은 시험까지 남은 기간의 10~20%",
      "Rawson · Dunlosky (2022), 연속 재학습: 여러 날에 걸쳐 기준까지 다시 맞히기",
      "Bertsch 외 (2007), 생성 효과 메타분석: 전체를 스스로 만들 때 효과가 큼",
      "Atkinson · Renkl · Merrill (2003): 단계를 하나씩 지워 가며 스스로 풀기",
      "Brunmair · Richter (2019), 교차 학습 메타분석: 구별 과제에서만 섞어서 연습"
    ]
  };

  // 공통 자리 끼워 넣기
  types.forEach(t => {
    t.build = function (sc) {
      const named = !!sc.v.name;
      return t.slots.flatMap(s => {
        if (s === "SAL") return [named ? COMMON.salNamed : COMMON.salUnknown];
        if (s === "CLOSE") return [named ? COMMON.closeNamed : COMMON.closeUnknown];
        if (s === "SIGN") return [COMMON.sign];
        if (s === "HELP") return [COMMON.help];
        if (s === "ENCL") return sc.v.encl ? [COMMON.encl] : [];
        if (s === "ENCLB") return sc.v.encl ? [COMMON.enclB] : [];
        return [s];
      });
    };
  });

  // 특정 유형에서만 쓰는 카드 (영어 정답 → 유형). 유형이 꺼져 있으면 숨김
  const cardFor = {
    "We would like to invite you to ___": "invite",
    "I am writing to inform you that ___": "invite",
    "We would be grateful if you could confirm your availability by ___.": "invite",
    "Thank you for considering this opportunity.": "invite",
    "I am writing to confirm that ___": "confirm",
    "With reference to your letter of ___,": "confirm",
    "Following our phone conversation,": "confirm",
    "We look forward to seeing you on ___.": "confirm",
    "Thank you for taking the time to ___": "thanks",
    "Thank you for your support and help in making ___ a success.": "thanks",
    "We look forward to seeing you again.": "thanks",
    "We look forward to working with you again.": "thanks",
    "I am writing to ask for your support for ___": "coop",
    "I am writing to apologize for ___": "confirm"
  };

  return { types, cards, grammar, sources, SIGN, cardFor };
})();
