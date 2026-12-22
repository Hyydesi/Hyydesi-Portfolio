/**
 * Every term on /dashboard, with the line shown when it is hovered (Term.tsx).
 * One place for the wording, so a label and its explanation never drift
 * apart. The definitions follow lib/analytics/aggregate.ts and bots.ts.
 */

export const GLOSSARY = {
  // Headline numbers
  visits: {
    label: "Lượt truy cập",
    tip: "Một chuỗi hoạt động liên tục trên site. Rời đi hơn 30 phút rồi quay lại thì tính là lượt mới. Bot đã được loại ra.",
  },
  visitors: {
    label: "Người xem",
    tip: "Số trình duyệt khác nhau. Một người dùng cả điện thoại và laptop được tính là 2; xoá dữ liệu trình duyệt cũng thành người mới.",
  },
  engaged: {
    label: "Lượt có tương tác",
    tip: "Lượt có ít nhất 10 giây hoạt động, hoặc xem từ 2 trang trở lên.",
  },
  avgActive: {
    label: "Thời gian TB trên site",
    tip: "Trung bình thời gian hoạt động của mỗi lượt: tab đang mở và người xem có thao tác trong 2 phút gần nhất. Không tính lúc tab bị ẩn hay bỏ máy.",
  },
  contact: {
    label: "Đã liên hệ",
    tip: "Tỉ lệ lượt có bấm Book a call, bấm hoặc copy email, hoặc mở một trang mạng xã hội. Đây là chuyển đổi quan trọng nhất của portfolio.",
  },
  returnRate: {
    label: "Tỉ lệ quay lại",
    tip: "Phần trăm người xem đã quay lại ít nhất một lần nữa (có từ lượt thứ 2 trở đi).",
  },
  bounce: {
    label: "Tỉ lệ thoát",
    tip: "Bounce rate: lượt chỉ xem 1 trang và ở lại dưới 10 giây. Càng thấp càng tốt; trên 60% nên xem lại phần đầu trang.",
  },
  pagesPerVisit: {
    label: "Trang mỗi lượt",
    tip: "Tổng số lượt xem trang chia cho số lượt truy cập.",
  },
  avgDepth: {
    label: "Độ sâu cuộn TB",
    tip: "Trung bình điểm sâu nhất mà đáy màn hình chạm tới, tính theo % chiều dài trang.",
  },
  completion: {
    label: "Đọc hết trang",
    tip: "Tỉ lệ lượt xem trang cuộn tới ít nhất 90% chiều dài trang.",
  },
  firstInput: {
    label: "Thời gian đến thao tác đầu",
    tip: "Trung vị thời gian từ lúc mở trang đến lần đầu click, gõ phím hoặc cuộn. Lâu quá nghĩa là trang tải chậm hoặc người xem chưa biết làm gì tiếp.",
  },
  frustrated: {
    label: "Lượt gặp khó chịu",
    tip: "Tỉ lệ lượt có ít nhất một dấu hiệu: rage click, dead click, quay đầu hoặc lỗi script.",
  },

  // Overview
  allTime: {
    label: "Tổng từ trước đến nay",
    tip: "Cộng tất cả từ lượt đầu tiên, đã bỏ bot. Không đổi theo khoảng thời gian hay bộ lọc đang chọn, và vẫn giữ nguyên khi dữ liệu chi tiết hết hạn lưu.",
  },
  pageviews: {
    label: "Lượt xem trang",
    tip: "Số lần một trang được mở. Một lượt truy cập xem 3 trang thì tính là 3.",
  },
  findings: {
    label: "Phát hiện",
    tip: "Những vấn đề được tính tự động từ số liệu của từng tuần, xếp từ nghiêm trọng nhất. Bắt đầu lại vào 0 giờ thứ Hai, nên lỗi đã sửa sẽ tự biến mất. Cần từ 5 lượt truy cập trong tuần.",
  },
  funnel: {
    label: "Phễu đến liên hệ",
    tip: "Các bước từ lúc vào trang đến lúc liên hệ. Mỗi bước chỉ đếm những lượt đã qua mọi bước phía trên, nên số chỉ giảm dần. Bước nào rơi nhiều nhất là chỗ cần sửa trước.",
  },
  goals: {
    label: "Mục tiêu",
    tip: "Những hành động có giá trị, và tỉ lệ lượt đã làm mỗi việc ít nhất một lần.",
  },
  daily: {
    label: "Lượt truy cập mỗi ngày",
    tip: "Xanh là lượt của người xem mới, cam là lượt của người đã từng ghé. Rê chuột lên cột để xem số.",
  },
  timeOnSite: {
    label: "Thời gian trên site",
    tip: "Phân bố thời gian hoạt động của mỗi lượt truy cập.",
  },

  // Attention
  attentionMap: {
    label: "Bản đồ chú ý",
    tip: "Trang thật của portfolio, vẽ đè nơi ánh mắt (ước lượng) hoặc con trỏ đã dừng, cùng các click. Lăn chuột trên khung để cuộn trang.",
  },
  gaze: {
    label: "Ánh mắt (ước lượng)",
    tip: "Không dùng camera. Mỗi 0,5 giây khi màn hình đứng yên, điểm nhìn được đặt theo con trỏ đang di chuyển, ngón tay vừa chạm, hoặc vị trí đọc hơi trên giữa màn hình. Càng đậm càng được nhìn nhiều.",
  },
  cursor: {
    label: "Con trỏ",
    tip: "Nơi con trỏ chuột đã đi qua. Chỉ có trên máy tính.",
  },
  click: {
    label: "Click",
    tip: "Một lần bấm hoặc chạm bình thường.",
  },
  rage: {
    label: "Rage click",
    tip: "Từ 3 click trở lên trong 0,8 giây ở cùng một chỗ: người xem bấm đi bấm lại vì phần tử không phản hồi như mong đợi.",
  },
  dead: {
    label: "Dead click",
    tip: "Click vào chữ, ảnh hoặc tiêu đề không phải nút hay link: người xem tưởng nó bấm được.",
  },
  attentionStrip: {
    label: "Dải chú ý",
    tip: "Toàn bộ chiều dài trang: mỗi đoạn đậm theo thời gian nó nằm trên màn hình. Khung đen là phần đang hiển thị; bấm vào dải để nhảy tới.",
  },
  reach: {
    label: "Độ phủ khi cuộn",
    tip: "Scroll reach: tỉ lệ lượt xem cuộn tới từng độ sâu của trang. Chỗ đường dốc xuống mạnh là nơi nhiều người dừng đọc.",
  },
  howGaze: {
    label: "Ánh mắt được ước lượng thế nào",
    tip: "Cách hệ thống đoán nơi người xem nhìn khi không có camera.",
  },
  aoi: {
    label: "Vùng quan tâm (AOI)",
    tip: "Area of interest: tiêu đề, đoạn văn, ảnh, nút hay khu vực mà ánh mắt đã dừng lại.",
  },
  seenBy: {
    label: "Được nhìn",
    tip: "Tỉ lệ lượt xem trang mà ánh mắt đã dừng ở phần tử này ít nhất một lần.",
  },
  dwell: {
    label: "Thời gian nhìn TB",
    tip: "Dwell time: thời gian ánh mắt nằm trên phần tử, trung bình trên những lượt đã nhìn thấy nó.",
  },
  ttff: {
    label: "Đến lần nhìn đầu",
    tip: "Time to first fixation: trung vị thời gian từ lúc mở trang đến lần đầu nhìn vào phần tử. Càng thấp càng dễ được tìm thấy.",
  },
  mostClicked: {
    label: "Được bấm nhiều nhất",
    tip: "Những phần tử được click nhiều nhất trên trang đang chọn.",
  },
  element: {
    label: "Phần tử",
    tip: "Loại phần tử và nội dung của nó: tiêu đề (h1–h3), đoạn văn (p), ảnh (img), link (nơi nó dẫn tới), nút (button) hoặc khu vực (section).",
  },

  // Journeys
  pages: {
    label: "Các trang",
    tip: "Mỗi trang của site và cách người xem dùng nó.",
  },
  views: {
    label: "Lượt xem",
    tip: "Số lần trang được mở.",
  },
  avgTime: {
    label: "Thời gian TB",
    tip: "Thời gian hoạt động trung bình trên trang.",
  },
  readToEnd: {
    label: "Đọc hết",
    tip: "Tỉ lệ lượt xem cuộn tới ít nhất 90% trang.",
  },
  firstAction: {
    label: "Thao tác đầu",
    tip: "Trung vị thời gian từ lúc mở trang đến lần đầu click, gõ phím hoặc cuộn.",
  },
  rereads: {
    label: "Đọc lại",
    tip: "Số lần trung bình người xem cuộn ngược lên hơn 300px. Cao có thể là nội dung hấp dẫn — hoặc khó hiểu, khó tìm.",
  },
  exitRate: {
    label: "Tỉ lệ rời",
    tip: "Exit rate: số lần trang là trang cuối của lượt truy cập, chia cho số lượt xem trang.",
  },
  landing: {
    label: "Trang đích",
    tip: "Landing page: trang đầu tiên của lượt truy cập, và các lượt bắt đầu ở đó diễn ra thế nào.",
  },
  paths: {
    label: "Luồng giữa các trang",
    tip: "Các bước chuyển trang phổ biến nhất trong cùng một lượt truy cập.",
  },
  from: { label: "Từ trang", tip: "Trang người xem đang ở." },
  to: { label: "Đến trang", tip: "Trang họ mở tiếp theo, hoặc rời khỏi site." },
  exitDepth: {
    label: "Độ sâu khi rời",
    tip: "Người xem đang ở bao nhiêu % chiều dài trang cuối cùng lúc rời đi.",
  },
  lastHeading: {
    label: "Tiêu đề cuối trên màn hình",
    tip: "Tiêu đề cuối cùng đang hiển thị lúc người xem rời đi — gợi ý nội dung khiến họ dừng lại.",
  },

  // Friction
  uturn: {
    label: "Quay đầu",
    tip: "U-turn: mở một trang rồi chuyển sang trang khác trong vòng 5 giây. Trang không đúng như link hứa hẹn.",
  },
  errorVisits: {
    label: "Lượt có lỗi",
    tip: "Lượt có lỗi JavaScript trên trình duyệt người xem, có thể làm hỏng một phần trang.",
  },
  problemElements: {
    label: "Phần tử gây khó chịu",
    tip: "Nơi xảy ra rage click và dead click, ở trang nào. Xem vị trí của chúng trên Bản đồ chú ý.",
  },
  scriptErrors: {
    label: "Lỗi script",
    tip: "Những thông báo lỗi JavaScript gặp nhiều nhất.",
  },
  vitals: {
    label: "Tốc độ (Core Web Vitals)",
    tip: "Bộ chỉ số tốc độ của Google, lấy ở mức p75: 75% lượt xem tốt bằng hoặc hơn con số này.",
  },
  lcp: {
    label: "LCP",
    tip: "Largest Contentful Paint: thời gian đến khi nội dung lớn nhất hiện ra. Tốt ≤ 2,5s, kém > 4s. Chỉ đo ở trang đầu của lượt.",
  },
  inp: {
    label: "INP",
    tip: "Interaction to Next Paint: thời gian phản hồi chậm nhất khi click hoặc gõ. Tốt ≤ 200ms, kém > 500ms.",
  },
  cls: {
    label: "CLS",
    tip: "Cumulative Layout Shift: mức bố cục bị nhảy khi tải. Tốt ≤ 0,1, kém > 0,25.",
  },
  ttfb: {
    label: "TTFB",
    tip: "Time to First Byte: thời gian server trả về byte đầu tiên. Tốt ≤ 800ms. Chỉ đo ở trang đầu của lượt.",
  },

  // Audience
  when: {
    label: "Thời điểm truy cập",
    tip: "Số lượt theo thứ trong tuần và giờ trong ngày, theo giờ Hồ Chí Minh. Ô càng đậm càng nhiều lượt.",
  },
  referrers: {
    label: "Nguồn giới thiệu",
    tip: "Referrer: trang web chứa link người xem đã bấm để tới portfolio. “Trực tiếp” là gõ địa chỉ hoặc mở từ app không gửi nguồn.",
  },
  countries: {
    label: "Quốc gia",
    tip: "Suy ra từ địa chỉ IP (IP gốc không được lưu).",
  },
  cities: {
    label: "Thành phố",
    tip: "Suy ra từ IP, có thể lệch với mạng di động hay VPN. Dấu ~ là đoán từ múi giờ của trình duyệt.",
  },
  campaigns: {
    label: "Chiến dịch (UTM)",
    tip: "Lượt đến từ link có gắn utm_source / utm_medium / utm_campaign, ví dụ …/?utm_source=linkedin.",
  },
  devices: { label: "Thiết bị", tip: "Máy tính, điện thoại hay máy tính bảng." },
  browsers: { label: "Trình duyệt", tip: "Trình duyệt người xem đang dùng." },
  os: { label: "Hệ điều hành", tip: "Hệ điều hành của thiết bị." },
  width: { label: "Bề rộng cửa sổ", tip: "Bề rộng cửa sổ trình duyệt (px) ở trang đầu của lượt." },
  languages: { label: "Ngôn ngữ", tip: "Ngôn ngữ cài trong trình duyệt của người xem." },

  // Visits
  recent: {
    label: "Lượt truy cập gần đây",
    tip: "Từng lượt truy cập, mới nhất trước. Bấm Phát lại để xem lại cách người đó cuộn, rê chuột và bấm.",
  },
  name: {
    label: "Tên",
    tip: "Tên bạn đặt cho một IP hoặc một trình duyệt, để nhận ra người quen. Bấm vào để đặt hoặc sửa; tên áp dụng cho mọi lượt cùng IP / trình duyệt đó.",
  },
  whenCol: { label: "Thời điểm", tip: "Lúc bắt đầu lượt truy cập, theo giờ Hồ Chí Minh. “mới” là lần đầu, “lần n” là lần thứ n." },
  location: { label: "Vị trí", tip: "Thành phố và quốc gia suy ra từ IP." },
  source: { label: "Nguồn", tip: "Trang đã dẫn người xem tới, kèm UTM nếu có." },
  time: { label: "Thời gian", tip: "Tổng thời gian hoạt động của lượt truy cập." },
  pagesCol: { label: "Trang", tip: "Số trang đã xem và thứ tự xem." },
  did: { label: "Đã làm", tip: "Những mục tiêu lượt này đã đạt: mở / đọc case study, đặt lịch, email, mạng xã hội, resume." },
  friction: { label: "Vướng", tip: "Dấu hiệu khó chịu trong lượt: rage click, dead click, quay đầu, lỗi." },
  leftAt: { label: "Rời ở", tip: "Trang cuối cùng và độ sâu đang cuộn tới lúc rời đi." },
  replay: {
    label: "Phát lại",
    tip: "Xem lại một lượt: trang được cuộn như người xem đã cuộn; chấm cam là con trỏ, vòng xanh là ánh mắt ước lượng, gợn đỏ / vàng là rage / dead click.",
  },
  bots: {
    label: "Bot đã loại",
    tip: "Lượt do máy mở, không phải người: kiểm tra link của Facebook, máy chủ ở data center, crawler, trình duyệt tự động, lượt không có bất kỳ thao tác nào. Không tính vào số liệu nào.",
  },
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;
