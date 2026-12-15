import React from "react";

function Hero() {
  return (
    <section className="container-fluid py-5" id="supportHero">
      <div className="container">
        <div className="mb-5" id="supportWrapper">
          <h4 className="fs-5 mb-0">Support Portal</h4>
          <a href="">Track Tickets</a>
        </div>
        <div className="row pb-3">
          <div className="col-6 pe-5">
            <h1 className="fs-4 mb-4">
              Search for an answer or browse help topics to create a ticket
            </h1>
            <input placeholder="Eg: how do i activate F&O, why is my order getting rejected.." />
            <div
              className="d-flex gap-3 mt-2 text-nowrap"
              style={{ fontSize: "14px" }}
            >
              <a href="">Track account opening</a>
              <a href="">Track segment activation</a>
              <a href="">Intraday margins</a>
              <a href="">Kite user manual</a>
            </div>
          </div>
          <div className="col-6 ps-5">
            <h1 className="fs-4 mb-3">Featured</h1>
            <ol style={{ lineHeight: "2.5" }}>
              <li>
                <a href="">Current Takeovers and Delisting - January 2024</a>
              </li>
              <li>
                <a href="">Latest Intraday leverages - MIS & CO</a>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
