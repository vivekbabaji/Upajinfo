
import "./Appinfo.css";
import { Link } from "react-router-dom";

export default function About() {
  return (
    <main className="appinfo-page">
      <article className="appinfo-document">
        
        <header className="appinfo-header">
          <Link className="appinfo-home" to="/">
            ← Home
          </Link>
          <div className="appinfo-emblem" aria-hidden="true">U</div>
          <p className="appinfo-kicker">UPAJINFO · PLATFORM PROFILE</p>
          <h1>About <span>Upaj Info</span></h1>
          <p className="appinfo-tagline">
            Know What’s Grown Around You. Buy Local. Grow Together.
          </p>
          <div className="appinfo-document-label">ABOUT THIS PLATFORM</div>
        </header>

        <div className="appinfo-content">

          {/* COMPLETE HINDI CONTENT */}
          <section className="appinfo-section">
            <p className="appinfo-section-number">01 · हिंदी संस्करण</p>
            <h2>हमारे बारे में</h2>

            <p>
              Upaj Info का उद्देश्य स्थानीय स्तर पर उगाई जाने वाली फसलों
              और सब्जियों की जानकारी किसानों एवं खरीदारों तक पहुँचाना है।
              हमारा प्लेटफॉर्म लोगों को यह जानने में मदद करता है कि उनके
              आसपास कौन-सी फसलें उपलब्ध हैं, किसान उन्हें किस कीमत पर
              बेचना चाहते हैं और वे कहाँ उगाई जा रही हैं।
            </p>

            <p>
              इसके माध्यम से किसान अपनी उपज अधिक खरीदारों तक पहुँचा सकते हैं
              और खरीदार अपने नजदीकी क्षेत्र में उपलब्ध ताजा कृषि उत्पादों
              को उचित कीमत पर खरीद सकते हैं।
            </p>

            <p>
              Upaj Info किसानों और खरीदारों दोनों को अपनी उपज बेचने और
              कृषि उत्पाद खरीदने के अधिक विकल्प प्रदान करेगा, जिससे
              प्रतिस्पर्धी कीमतों के माध्यम से दोनों पक्षों को उचित मूल्य
              मिल सके।
            </p>
          </section>

          <section className="appinfo-section appinfo-mission">
            <p className="appinfo-section-number">02 · हमारा मिशन</p>
            <h2>हमारा मिशन</h2>

            <p>
              स्थानीय उपज को स्थानीय लोगों तक पहुँचाना, कृषि उत्पादों की
              उपलब्धता और कीमतों में पारदर्शिता लाना तथा किसानों और
              खरीदारों के बीच सीधा संपर्क स्थापित करना हमारा मिशन है।
              हम स्थानीय कृषि को बढ़ावा देकर किसानों और खरीदारों दोनों
              के लिए एक सुविधाजनक और लाभकारी बाजार तैयार करना चाहते हैं।
            </p>
          </section>

          <section className="appinfo-section">
            <p className="appinfo-section-number">03 · Upaj Info क्यों?</p>
            <h2>Upaj Info क्यों?</h2>

            <ul className="appinfo-benefits">
              <li>अपने आसपास उपलब्ध फसलों और सब्जियों की जानकारी।</li>
              <li>स्थानीय उत्पादों की कीमत और उपलब्धता एक ही जगह पर।</li>
              <li>किसानों को नए खरीदारों तक पहुँचने का अवसर।</li>
              <li>किसानों और खरीदारों के बीच सीधा संवाद।</li>
              <li>खरीदने और बेचने के अधिक विकल्प तथा उचित मूल्य।</li>
            </ul>
          </section>

          {/* COMPLETE ENGLISH CONTENT */}
          <section className="appinfo-section">
            <p className="appinfo-section-number">04 · ENGLISH VERSION</p>
            <h2>About Us</h2>

            <p>
              Upaj Info aims to connect farmers and buyers through information
              about locally grown crops and vegetables. Our platform helps
              people discover what is being grown in their surrounding areas,
              where it is available, and at what price farmers are willing
              to sell their produce.
            </p>

            <p>
              It enables farmers to reach more potential buyers, while helping
              buyers discover and purchase fresh agricultural products
              available in nearby locations at reasonable prices.
            </p>

            <p>
              Upaj Info provides both farmers and buyers with more options
              to sell and purchase agricultural products, encouraging
              competitive pricing and fair value for everyone.
            </p>
          </section>

          <section className="appinfo-section appinfo-mission">
            <p className="appinfo-section-number">05 · OUR MISSION</p>
            <h2>Our Mission</h2>

            <p>
              Our mission is to make locally grown produce accessible to
              nearby communities, improve transparency in product availability
              and pricing, and establish direct connections between farmers
              and buyers. We aim to promote local agriculture and create
              a convenient and beneficial marketplace for everyone.
            </p>
          </section>

          <section className="appinfo-section">
            <p className="appinfo-section-number">06 · WHY UPAJ INFO</p>
            <h2>Why Upaj Info?</h2>

            <ul className="appinfo-benefits">
              <li>Discover crops and vegetables available in nearby areas.</li>
              <li>Access local product availability and pricing in one place.</li>
              <li>Help farmers reach more potential buyers.</li>
              <li>Enable direct communication between farmers and buyers.</li>
              <li>Provide more buying and selling options at fair prices.</li>
            </ul>
          </section>

        </div>

        <footer className="appinfo-footer">
          <strong>UPAJINFO</strong>
          <span>स्थानीय उपज · बेहतर जुड़ाव</span>
          <span>LOCAL PRODUCE · BETTER CONNECTIONS</span>
        </footer>

        <div
          className="appinfo-machine-line"
          aria-label="UpajInfo platform profile"
        >
          UPAJINFO &lt;&lt;  LOCAL GROWERS
        </div>

      </article>
    </main>
  );
}
