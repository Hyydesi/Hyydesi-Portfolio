import type { Metadata } from "next";
import { TrackingToggle } from "@/components/dashboard/TrackingToggle";
import "../dashboard.css";

/**
 * /dashboard/guide — what every part of the dashboard shows and what its
 * terms mean, in Vietnamese, for reading the numbers back later. Behind the
 * same password as the dashboard. The definitions here mirror the ones in
 * lib/analytics/aggregate.ts and components/Tracker.tsx; change them together.
 */

export const metadata: Metadata = {
  title: "Hướng dẫn — Dashboard",
  robots: { index: false, follow: false },
};

type Term = { term: string; en?: string; body: React.ReactNode };

const TABS: { name: string; what: string; parts: [string, string][] }[] = [
  {
    name: "Overview",
    what: "Bức tranh chung: có bao nhiêu người ghé, họ ở lại thế nào, bao nhiêu người liên hệ, và những vấn đề cần xử lý trước.",
    parts: [
      ["12 ô KPI", "Mỗi ô là một chỉ số chính, kèm mũi tên so với kỳ trước có cùng độ dài (ví dụ 30 ngày này so với 30 ngày trước đó). Xanh là tốt lên, đỏ là xấu đi — với Bounce rate, Time to first action và Frustrated visits thì giảm mới là tốt."],
      ["Findings", "Những phát hiện được tính tự động từ số liệu, xếp theo mức độ: Critical (✕) → Warning (!) → Note (i) → Good (✓). Chỉ xuất hiện khi có từ 5 lượt truy cập trở lên."],
      ["Funnel to getting in touch", "Phễu 6 bước từ lúc vào trang đến lúc liên hệ. Mỗi bước chỉ đếm những lượt đã qua tất cả các bước phía trên, nên con số chỉ giảm dần. “−x% from above” là số người rơi rụng so với bước ngay trên."],
      ["Goals", "Tỉ lệ lượt truy cập đã làm từng việc quan trọng ít nhất một lần: mở case study, đọc case study, bấm Book a call, email, mở mạng xã hội, mở resume."],
      ["Visits per day", "Số lượt mỗi ngày; xanh là khách mới, cam là khách quay lại. Rê chuột lên cột để xem số cụ thể."],
      ["Time on site", "Phân bố thời gian hoạt động của mỗi lượt, theo các khoảng từ dưới 10 giây đến trên 10 phút."],
    ],
  },
  {
    name: "Attention",
    what: "Người xem nhìn vào đâu, rê chuột ở đâu, bấm vào đâu và đọc tới đâu — trên chính trang thật.",
    parts: [
      ["Attention map", "Trang thật của portfolio được nhúng vào khung xem trước, ở kích thước cửa sổ phổ biến nhất của người xem. Lăn chuột trên khung để cuộn trang. Chọn trang ở ô bên trên, và Desktop hoặc Phone."],
      ["Lớp Gaze (est.)", "Bản đồ nhiệt màu xanh: nơi ánh mắt nhiều khả năng đã dừng lại (ước lượng — xem mục “Ánh mắt được ước lượng thế nào”). Càng đậm càng được nhìn nhiều, so với điểm được nhìn nhiều nhất của trang."],
      ["Lớp Cursor", "Bản đồ nhiệt màu cam: nơi con trỏ chuột đã đi qua. Chỉ có trên desktop."],
      ["Clicks", "Chấm hồng là click thường, đỏ là rage click, vàng là dead click."],
      ["Dải attention (bên trái)", "Toàn bộ chiều dài trang từ trên xuống dưới, mỗi đoạn tô đậm theo thời gian nó nằm trên màn hình. Khung viền đen là phần đang hiển thị trong khung xem trước. Bấm vào dải để nhảy tới đoạn đó."],
      ["Scroll reach", "Tỉ lệ lượt xem cuộn tới từng độ sâu của trang. Chỗ đường dốc xuống mạnh là nơi nhiều người dừng đọc."],
      ["Areas of interest", "Bảng các phần tử (tiêu đề, đoạn văn, ảnh, nút, link, khu vực) mà ánh mắt đã dừng lại, cùng các chỉ số Seen by, Avg dwell, Time to first look và số click."],
      ["Most clicked", "Những phần tử được bấm nhiều nhất trên trang đang chọn."],
    ],
  },
  {
    name: "Journeys",
    what: "Người xem đi qua site như thế nào: vào từ đâu, đi tiếp đi đâu, và rời đi ở đâu.",
    parts: [
      ["Pages", "Mỗi trang với số lượt xem, thời gian trung bình, độ sâu cuộn, tỉ lệ đọc hết, thời gian đến thao tác đầu tiên, số lần đọc lại và exit rate."],
      ["Landing pages", "Trang mà lượt truy cập bắt đầu, kèm bounce rate, thời gian trung bình và tỉ lệ liên hệ của những lượt bắt đầu ở đó."],
      ["Paths between pages", "Các bước chuyển trang phổ biến nhất. “left the site” nghĩa là rời site từ trang đó."],
      ["Exit depth", "Khi rời đi, người xem đang ở độ sâu nào của trang cuối cùng."],
      ["Last heading in view", "Tiêu đề cuối cùng đang hiển thị trên màn hình lúc họ rời đi — gợi ý nội dung nào khiến họ dừng lại."],
    ],
  },
  {
    name: "Friction",
    what: "Những chỗ người xem gặp khó: bấm mãi không được, bấm vào thứ không bấm được, vào rồi quay ra ngay, lỗi, trang chậm.",
    parts: [
      ["4 ô đầu", "Tổng số rage click, dead click, U-turn và số lượt có lỗi script trong khoảng thời gian đang xem."],
      ["Problem elements", "Phần tử nào bị rage click hay dead click, ở trang nào. Xem vị trí của chúng trên Attention map."],
      ["Script errors", "Những thông báo lỗi JavaScript gặp nhiều nhất."],
      ["Speed (Core Web Vitals)", "Tốc độ từng trang theo bộ chỉ số của Google, lấy ở mức p75. Mỗi số có nhãn Good / Warning / Critical theo ngưỡng chuẩn (xem bảng ngưỡng bên dưới)."],
    ],
  },
  {
    name: "Audience",
    what: "Người xem là ai: đến lúc nào, từ đâu, dùng thiết bị gì.",
    parts: [
      ["When they come", "Lưới thứ × giờ (theo giờ Hồ Chí Minh): ô càng đậm càng nhiều lượt. Dùng để biết nên đăng bài hay gửi portfolio vào lúc nào."],
      ["Referring sites", "Trang web đã dẫn người xem tới (LinkedIn, Behance, Google…). “Direct” là gõ thẳng địa chỉ hoặc mở từ app/tin nhắn không gửi kèm nguồn."],
      ["Countries / Cities", "Vị trí lấy từ địa chỉ IP do Vercel cung cấp (IP không được lưu). Dấu ~ nghĩa là thành phố được đoán từ múi giờ của trình duyệt, khi không có thông tin IP (ví dụ khi chạy ở máy local)."],
      ["Campaigns", "Lượt đến từ link có gắn UTM. Xem mục UTM bên dưới."],
      ["Devices, Browsers, Operating systems, Window width, Languages", "Loại thiết bị, trình duyệt, hệ điều hành, bề rộng cửa sổ (px) và ngôn ngữ trình duyệt."],
    ],
  },
  {
    name: "Visits",
    what: "Từng lượt truy cập riêng lẻ, mới nhất trước — để xem lại hành vi cụ thể của một người.",
    parts: [
      ["Recent visits", "Thời điểm, vị trí, thiết bị, nguồn, thời gian, các trang đã xem, việc đã làm (Did), vấn đề gặp phải (Friction) và nơi rời đi. Nhãn “new” là lần đầu, “visit #n” là lần thứ n."],
      ["Replay", "Phát lại một lượt xem: trang được cuộn đúng như người xem đã cuộn, chấm cam là con trỏ, vòng xanh là ánh mắt ước lượng (viền liền: đang theo con trỏ; viền đứt: dự đoán theo vị trí đọc). Gợn đỏ là rage click, vàng là dead click. Những quãng đứng yên dài được tự bỏ qua."],
      ["Definitions", "Bản tóm tắt định nghĩa bằng tiếng Anh ngay trong dashboard."],
    ],
  },
];

const TERMS: { group: string; items: Term[] }[] = [
  {
    group: "Lượt truy cập & người xem",
    items: [
      { term: "Visit", en: "lượt truy cập", body: "Một chuỗi hoạt động liên tục trên site. Nếu người xem rời đi hơn 30 phút rồi quay lại, đó là một visit mới." },
      { term: "Visitor", en: "người xem", body: "Một trình duyệt, nhận diện bằng một mã ngẫu nhiên lưu trong trình duyệt đó. Cùng một người dùng điện thoại và laptop sẽ được tính là 2 visitor; xoá dữ liệu trình duyệt cũng tạo visitor mới." },
      { term: "Page view", en: "lượt xem trang", body: "Mỗi lần một trang được mở trong một visit." },
      { term: "New / Returning", body: "New là visit đầu tiên của trình duyệt đó; Returning là visit thứ 2 trở đi." },
      { term: "Active time", en: "thời gian hoạt động", body: "Thời gian tab đang hiển thị và người xem có thao tác (chuột, cuộn, phím, chạm) trong vòng 2 phút gần nhất. Không tính lúc tab bị ẩn hay bỏ máy đó." },
    ],
  },
  {
    group: "Chỉ số chính (KPI)",
    items: [
      { term: "Engaged visits", body: "Tỉ lệ visit có ít nhất 10 giây hoạt động, hoặc xem từ 2 trang trở lên." },
      { term: "Bounce rate", body: "Tỉ lệ visit chỉ xem 1 trang và ở lại dưới 10 giây. Càng thấp càng tốt." },
      { term: "Return rate", body: "Tỉ lệ visitor đã quay lại (có ít nhất một visit thứ 2) trong khoảng thời gian đang xem." },
      { term: "Reached out", body: "Tỉ lệ visit có hành động liên hệ: bấm Book a call (Calendly), bấm hoặc copy email, hoặc mở một trang mạng xã hội." },
      { term: "Pages per visit", body: "Số lượt xem trang chia cho số visit." },
      { term: "Avg scroll depth", body: "Trung bình điểm sâu nhất mà đáy màn hình đã chạm tới trên mỗi trang, tính theo % chiều dài trang." },
      { term: "Read to the end", body: "Tỉ lệ lượt xem trang cuộn tới ít nhất 90% chiều dài trang." },
      { term: "Time to first action", body: "Trung vị thời gian từ lúc mở trang đến thao tác đầu tiên (click, phím, cuộn). Quá lâu có thể nghĩa là trang tải chậm hoặc người xem chưa biết làm gì tiếp." },
      { term: "Frustrated visits", body: "Tỉ lệ visit có ít nhất một dấu hiệu khó chịu: rage click, dead click, U-turn hoặc lỗi script." },
    ],
  },
  {
    group: "Phễu & mục tiêu",
    items: [
      { term: "Funnel", en: "phễu", body: "Landed (mọi visit) → Engaged → Browsed work (mở /work hoặc một project) → Opened a case study (mở /work/<tên-project>) → Read a case study → Reached out." },
      { term: "Goal", en: "mục tiêu", body: "Một hành động có giá trị: Opened a case study, Read a case study, Clicked Book a call, Email (clicked or copied), Opened a social profile, Opened the resume." },
      { term: "Case study read", body: "Một case study được tính là đã đọc khi người xem cuộn tới 75% trang hoặc ở lại từ 60 giây." },
      { term: "Conversion", en: "chuyển đổi", body: "Tỉ lệ visit hoàn thành một mục tiêu. Trong dashboard, “Reached out” là chuyển đổi quan trọng nhất." },
    ],
  },
  {
    group: "Sự chú ý & ánh mắt",
    items: [
      { term: "Gaze (est.)", en: "ánh mắt ước lượng", body: "Vị trí mắt nhiều khả năng đang nhìn, được tính mỗi 0,5 giây khi màn hình đứng yên. Không dùng camera. Xem mục “Ánh mắt được ước lượng thế nào”." },
      { term: "Fixation", en: "điểm dừng mắt", body: "Một lần ánh mắt dừng lại ở một chỗ. Ở đây mỗi mẫu gaze 0,5 giây được xem là một fixation; lúc cuộn nhanh thì không có fixation." },
      { term: "AOI — Area of interest", en: "vùng quan tâm", body: "Một phần tử trên trang được theo dõi riêng: tiêu đề, đoạn văn, ảnh, video, nút, link, hoặc cả một khu vực (section) khi ánh mắt không rơi vào phần tử nào cụ thể. Có thể tự đặt tên cho một vùng bằng thuộc tính data-aoi=\"Tên\" trong code." },
      { term: "Seen by", body: "Tỉ lệ lượt xem trang mà ánh mắt đã dừng ở AOI đó ít nhất một lần." },
      { term: "Dwell / Avg dwell", en: "thời gian dừng mắt", body: "Tổng thời gian ánh mắt nằm trên AOI, trung bình trên những lượt đã nhìn thấy nó." },
      { term: "Time to first look (TTFF)", en: "Time to first fixation", body: "Trung vị thời gian từ lúc mở trang đến lần đầu nhìn vào AOI. Càng thấp nghĩa là càng dễ được tìm thấy — quan trọng với nút Book a call." },
      { term: "Attention strip", en: "dải chú ý", body: "Mỗi đoạn của trang đã nằm trên màn hình bao lâu (trung bình mỗi lượt xem)." },
      { term: "Scroll reach", body: "Tỉ lệ lượt xem đã cuộn tới mỗi độ sâu. Một “scroll cliff” là chỗ tỉ lệ này tụt mạnh (từ 20% trở lên giữa hai đoạn liền nhau)." },
      { term: "Heatmap", en: "bản đồ nhiệt", body: "Màu càng đậm là càng nhiều điểm dồn lại ở đó, tính tương đối so với chỗ đậm nhất của cả trang." },
      { term: "Re-reads (scroll back)", body: "Số lần người xem cuộn ngược lên hơn 300px để đọc lại, tính trung bình mỗi lượt xem. Cao có thể nghĩa là nội dung hấp dẫn — hoặc khó hiểu, hoặc khó tìm." },
    ],
  },
  {
    group: "Hành trình",
    items: [
      { term: "Landing page", en: "trang đích", body: "Trang đầu tiên của một visit." },
      { term: "Exit page / Exit rate", body: "Trang cuối cùng của một visit. Exit rate của một trang = số lần nó là trang cuối ÷ số lượt xem nó." },
      { term: "Exit depth", body: "Độ sâu cuộn trên trang cuối, tại thời điểm rời đi." },
      { term: "Path", en: "luồng", body: "Một bước chuyển từ trang này sang trang khác trong cùng visit." },
      { term: "Referrer", en: "nguồn giới thiệu", body: "Trang web chứa link mà người xem đã bấm để tới portfolio." },
      { term: "UTM", body: "Tham số gắn vào link để biết lượt đến từ đâu, ví dụ …/?utm_source=linkedin&utm_medium=post&utm_campaign=klever. Nên gắn UTM khi gửi portfolio cho từng công ty hoặc đăng ở từng nơi." },
    ],
  },
  {
    group: "Dấu hiệu khó chịu",
    items: [
      { term: "Rage click", body: "Từ 3 click trở lên trong vòng 0,8 giây, cách nhau không quá 40px. Thường do phần tử phản hồi chậm hoặc không làm điều người xem mong đợi. Một chuỗi như vậy tính là 1 rage click." },
      { term: "Dead click", body: "Click vào chữ, ảnh hoặc tiêu đề không phải là nút hay link (và con trỏ không thành hình bàn tay). Nghĩa là người xem tưởng nó bấm được. Bôi đen chữ để copy không bị tính." },
      { term: "U-turn", body: "Mở một trang rồi chuyển sang trang khác trong vòng 5 giây hoạt động. Thường là trang không đúng như link hứa hẹn." },
      { term: "Script error", body: "Lỗi JavaScript xảy ra trên trình duyệt người xem — có thể làm hỏng một phần trang." },
    ],
  },
  {
    group: "Tốc độ (Core Web Vitals)",
    items: [
      { term: "LCP — Largest Contentful Paint", body: "Thời gian đến khi nội dung lớn nhất (ảnh hero, tiêu đề lớn) hiện ra. Chỉ đo ở trang đầu tiên của visit, và dừng đo khi người xem bắt đầu thao tác." },
      { term: "INP — Interaction to Next Paint", body: "Thời gian phản hồi chậm nhất khi người xem click hoặc gõ phím trên trang." },
      { term: "CLS — Cumulative Layout Shift", body: "Mức độ bố cục bị nhảy (ví dụ ảnh tải xong đẩy chữ xuống). Không có đơn vị; càng gần 0 càng tốt." },
      { term: "TTFB — Time to First Byte", body: "Thời gian server trả về byte đầu tiên. Chỉ đo ở trang đầu tiên của visit." },
      { term: "p75", en: "phân vị 75", body: "Giá trị mà 75% lượt xem tốt bằng hoặc hơn. Google dùng mức này để đánh giá trang: nếu p75 tốt thì đa số người xem có trải nghiệm tốt." },
    ],
  },
  {
    group: "Đọc số liệu",
    items: [
      { term: "Segment", en: "phân khúc", body: "Bộ lọc thiết bị (Desktop / Phone / Tablet) và loại người xem (New / Returning) ở thanh trên. Bộ lọc nằm trong địa chỉ trang nên có thể gửi link cho người khác xem đúng góc nhìn đó." },
      { term: "So với kỳ trước", body: "Mỗi KPI được so với khoảng thời gian liền trước có cùng độ dài, cùng bộ lọc. “No earlier data” là kỳ trước chưa có số liệu." },
      { term: "Trung bình vs trung vị", body: "Trung bình bị kéo lệch bởi vài lượt rất dài; trung vị (median) là giá trị ở giữa, phản ánh lượt “điển hình” tốt hơn." },
      { term: "Cỡ mẫu (n)", body: "Với dưới 5 visit, Findings tạm ẩn vì tỉ lệ chưa có ý nghĩa. Muốn kết luận chắc chắn về một trang hay một thay đổi, nên chờ ít nhất khoảng 30 lượt cho mỗi nhóm so sánh." },
    ],
  },
];

const THRESHOLDS: [string, string, string, string][] = [
  ["LCP", "≤ 2,5 s", "2,5 – 4 s", "> 4 s"],
  ["INP", "≤ 200 ms", "200 – 500 ms", "> 500 ms"],
  ["CLS", "≤ 0,1", "0,1 – 0,25", "> 0,25"],
  ["TTFB", "≤ 800 ms", "0,8 – 1,8 s", "> 1,8 s"],
];

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const TOC: [string, string][] = [
  ["Cách dùng dashboard", "cach-dung"],
  ["Các tab", "cac-tab"],
  ["Thuật ngữ", "thuat-ngu"],
  ["Ánh mắt được ước lượng thế nào", "anh-mat"],
  ["Ngưỡng tham khảo", "nguong"],
  ["Quy trình gợi ý", "quy-trinh"],
  ["Lưu trữ & quyền riêng tư", "luu-tru"],
];

export default function GuidePage() {
  return (
    <main className="dash guide">
      <div className="guide-layout">
        <aside className="guide-toc" aria-label="Mục lục">
          <a href="/dashboard" className="guide-back">
            ← Về dashboard
          </a>
          <nav>
            {TOC.map(([label, id]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </nav>
        </aside>

        <article className="guide-body">
          <header>
            <h1>Hướng dẫn đọc dashboard</h1>
            <p className="lead">
              Giải thích từng phần và từng thuật ngữ trong dashboard theo dõi lượt truy cập portfolio — để xem lại
              mỗi khi cần đọc số liệu.
            </p>
          </header>

          <section id="cach-dung">
            <h2>Cách dùng dashboard</h2>
            <ul>
              <li>
                <b>Khoảng thời gian:</b> 7, 30 hoặc 90 ngày ở góc trên bên phải. Mọi chỉ số được so với khoảng liền
                trước có cùng độ dài.
              </li>
              <li>
                <b>Tab:</b> Overview, Attention, Journeys, Friction, Audience, Visits — mỗi tab trả lời một câu hỏi.
              </li>
              <li>
                <b>Bộ lọc:</b> chọn thiết bị và loại người xem để so sánh các nhóm (ví dụ chỉ xem người dùng điện thoại).
              </li>
              <li>
                <b>Export CSV / JSON:</b> tải dữ liệu thô theo bộ lọc hiện tại. CSV có một dòng cho mỗi lượt xem trang,
                mở được bằng Google Sheets hay Excel; JSON chứa toàn bộ từng visit.
              </li>
              <li>
                <b>Rê chuột</b> lên biểu đồ để xem số cụ thể; <b>lăn chuột</b> trên khung xem trước để cuộn trang.
              </li>
            </ul>
          </section>

          <section id="cac-tab">
            <h2>Các tab</h2>
            {TABS.map((tab) => (
              <div className="guide-card" key={tab.name}>
                <h3>{tab.name}</h3>
                <p className="muted">{tab.what}</p>
                <dl>
                  {tab.parts.map(([name, body]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{body}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </section>

          <section id="thuat-ngu">
            <h2>Thuật ngữ</h2>
            {TERMS.map((group) => (
              <div className="guide-card" key={group.group} id={slug(group.group)}>
                <h3>{group.group}</h3>
                <dl>
                  {group.items.map((item) => (
                    <div key={item.term}>
                      <dt>
                        {item.term}
                        {item.en ? <span className="muted"> · {item.en}</span> : null}
                      </dt>
                      <dd>{item.body}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </section>

          <section id="anh-mat">
            <h2>Ánh mắt được ước lượng thế nào</h2>
            <p>
              Không có camera thì không thể đo chuyển động mắt thật. Thay vào đó, cứ mỗi 0,5 giây khi màn hình đứng
              yên, hệ thống đặt điểm nhìn ở nơi các nghiên cứu eye-tracking cho thấy mắt có khả năng cao nhất đang nhìn:
            </p>
            <ol>
              <li>
                <b>Theo con trỏ chuột</b> nếu chuột vừa di chuyển trong 2 giây gần nhất — mắt và chuột đi cùng nhau phần
                lớn thời gian.
              </li>
              <li>
                <b>Theo ngón tay</b> trên điện thoại, trong 1 giây sau khi chạm.
              </li>
              <li>
                <b>Theo vị trí đọc</b> trong các trường hợp còn lại: hơi trên giữa màn hình (40% chiều cao), đúng vào nội
                dung ở đó; với đoạn chữ thì lệch về phía đầu dòng, nơi mắt bắt đầu đọc.
              </li>
            </ol>
            <p>
              Khi cuộn nhanh (hơn 600px mỗi nửa giây), người xem đang lướt chứ không đọc, nên không ghi điểm nhìn.
              Dashboard cho biết bao nhiêu % điểm nhìn đến từ con trỏ, bao nhiêu % là dự đoán.
            </p>
            <p className="guide-callout">
              Nên hiểu gaze là <b>nơi sự chú ý nhiều khả năng đã đến</b>: rất hữu ích để so sánh các phần trong một trang
              (phần nào được nhìn nhiều, phần nào bị bỏ qua, nút nào được tìm thấy muộn), nhưng không chính xác tới
              từng pixel như eye-tracker thật.
            </p>
          </section>

          <section id="nguong">
            <h2>Ngưỡng tham khảo</h2>
            <h3>Core Web Vitals (theo Google, mức p75)</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Chỉ số</th>
                    <th>✓ Good</th>
                    <th>! Cần cải thiện</th>
                    <th>✕ Kém</th>
                  </tr>
                </thead>
                <tbody>
                  {THRESHOLDS.map(([name, good, mid, poor]) => (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>{good}</td>
                      <td>{mid}</td>
                      <td>{poor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Gợi ý cho một portfolio</h3>
            <ul>
              <li>
                <b>Bounce rate</b> dưới 40% là tốt; trên 60% nên xem lại phần đầu trang chủ.
              </li>
              <li>
                <b>Thời gian trên case study</b> từ 1 phút trở lên cho thấy người xem thật sự đọc.
              </li>
              <li>
                <b>Scroll cliff</b> trên 20% ở một đoạn là dấu hiệu nội dung ở đó trông như đã hết trang, hoặc kém hấp dẫn.
              </li>
              <li>
                <b>Time to first look</b> của nút Book a call càng thấp càng tốt — nếu trên 10 giây hoặc Seen by thấp,
                nút đang bị khuất.
              </li>
              <li>Mọi rage click và dead click lặp lại trên cùng một phần tử đều đáng sửa.</li>
            </ul>
            <p className="muted">
              Đây là mức tham khảo chung, không phải chuẩn tuyệt đối — so sánh với chính số liệu các kỳ trước của bạn là
              cách đọc đáng tin nhất.
            </p>
          </section>

          <section id="quy-trinh">
            <h2>Quy trình gợi ý</h2>
            <ol>
              <li>
                <b>Overview → Findings:</b> chọn vấn đề nghiêm trọng nhất.
              </li>
              <li>
                <b>Attention / Friction:</b> xem vấn đề nằm ở đâu trên trang (heatmap, AOI, problem elements).
              </li>
              <li>
                <b>Visits → Replay:</b> xem lại vài lượt cụ thể để hiểu vì sao.
              </li>
              <li>
                <b>Đặt giả thuyết</b> (ví dụ: “Nút Book a call bị khuất nên ít người bấm”) và sửa trang.
              </li>
              <li>
                <b>So sánh</b> chỉ số trước và sau thay đổi bằng khoảng thời gian và bộ lọc tương ứng.
              </li>
            </ol>
          </section>

          <section id="luu-tru">
            <h2>Lưu trữ & quyền riêng tư</h2>
            <ul>
              <li>
                Khi chạy ở máy local, dữ liệu được lưu trong <code>.analytics/visits.json</code> (không đưa lên git). Trên
                Vercel, dữ liệu được lưu trong Upstash Redis (biến <code>KV_REST_API_URL</code> /{" "}
                <code>KV_REST_API_TOKEN</code>) và giữ 180 ngày.
              </li>
              <li>Địa chỉ IP của người xem không bao giờ được lưu, chỉ lưu quốc gia và thành phố suy ra từ nó.</li>
              <li>
                Trình duyệt đã mở dashboard sẽ tự được bỏ ra khỏi số liệu, để lượt xem của chính bạn không làm sai số.
                Bạn có thể bật lại ở đây:
              </li>
            </ul>
            <TrackingToggle />
          </section>
        </article>
      </div>
    </main>
  );
}
