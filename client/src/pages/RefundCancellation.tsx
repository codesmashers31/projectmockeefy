import React from 'react';
import { ShieldCheck, HelpCircle, ArrowRight, Clock, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';

const RefundCancellation = () => {
  return (
    <div className="min-h-screen bg-[#EEF2F6] flex flex-col font-sans relative selection:bg-[#EAF2FF] selection:text-[#0755E8]">
      {/* Ambient background glow */}
      <div 
        className="absolute top-0 inset-x-0 h-96 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 65% 50% at 50% 0%, rgba(7, 85, 232, 0.08), transparent 75%)"
        }}
      />

      <div className="sticky top-0 z-50">
        <Navigation />
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto py-10 sm:py-14 px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
        {/* Header Section */}
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50/80 border border-blue-200/80 shadow-xs text-[#0755E8] text-[11px] font-black uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0755E8]" />
            <span>LEGAL &amp; TRUST POLICY</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            Refund and{" "}
            <span className="bg-gradient-to-r from-[#0755E8] via-[#0A47B8] to-[#032C82] bg-clip-text text-transparent">
              Cancellation Policy
            </span>
          </h1>

          <div className="flex items-center justify-center gap-3 text-xs text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Effective Date: 2026</span>
            </span>
            <span>•</span>
            <span className="text-[#0755E8] font-bold">100% Candidate Money Safety Guarantee</span>
          </div>
        </div>

        {/* Structured Policy Container Card */}
        <div className="bg-white rounded-3xl border border-slate-300/90 p-6 sm:p-9 md:p-10 shadow-[0_4px_24px_rgba(15,23,42,0.04)] space-y-7 relative overflow-hidden">
          {/* Introductory Callout Box */}
          <div className="p-4.5 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/70 via-white to-indigo-50/50 border border-blue-200/80 shadow-2xs flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100/70 text-[#0755E8] border border-blue-200/80 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
              <FileText className="w-4 h-4" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed pt-0.5">
              This refund and cancellation policy outlines how you can cancel or seek a refund for a product / service that you have purchased through the Platform. Under this policy:
            </p>
          </div>

          {/* Numbered Policy Clauses */}
          <div className="space-y-6 divide-y divide-slate-100">
            {/* Clause 1 */}
            <div className="flex items-start gap-4 pt-4 first:pt-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100/70 text-[#0755E8] border border-blue-200/80 font-black text-xs flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                1
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                  Cancellations will only be considered if the request is made 3 days of placing the order. However, cancellation requests may not be entertained if the orders have been communicated to such sellers / merchant(s) listed on the Platform and they have initiated the process of shipping them, or the product is out for delivery. In such an event, you may choose to reject the product at the doorstep.
                </p>
              </div>
            </div>

            {/* Clause 2 */}
            <div className="flex items-start gap-4 pt-5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100/70 text-[#0755E8] border border-blue-200/80 font-black text-xs flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                2
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                  Mockeefy does not accept cancellation requests for perishable items like flowers, eatables, etc. However, the refund / replacement can be made if the user establishes that the quality of the product delivered is not good.
                </p>
              </div>
            </div>

            {/* Clause 3 */}
            <div className="flex items-start gap-4 pt-5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100/70 text-[#0755E8] border border-blue-200/80 font-black text-xs flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                3
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                  In case of receipt of damaged or defective items, please report to our customer service team. The request would be entertained once the seller/ merchant listed on the Platform, has checked and determined the same at its own end. This should be reported within 3 days of receipt of products. In case you feel that the product received is not as shown on the site or as per your expectations, you must bring it to the notice of our customer service within 3 days of receiving the product. The customer service team after looking into your complaint will take an appropriate decision.
                </p>
              </div>
            </div>

            {/* Clause 4 */}
            <div className="flex items-start gap-4 pt-5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100/70 text-[#0755E8] border border-blue-200/80 font-black text-xs flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                4
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                  In case of complaints regarding the products that come with a warranty from the manufacturers, please refer the issue to them.
                </p>
              </div>
            </div>

            {/* Clause 5 */}
            <div className="flex items-start gap-4 pt-5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100/70 text-[#0755E8] border border-blue-200/80 font-black text-xs flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                5
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                  In case of any refunds approved by Mockeefy, it will take 2 days for the refund to be processed to you.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Support Assurance Banner */}
        <div className="bg-gradient-to-r from-blue-50/60 via-white to-indigo-50/50 border border-slate-300/80 rounded-2xl p-4.5 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">Need assistance with a refund?</h3>
              <p className="text-xs text-slate-500 font-medium">Our customer support team is available to assist you 24/7.</p>
            </div>
          </div>

          <Link
            to="/help"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645c7] hover:to-[#083a96] text-white rounded-xl text-xs font-extrabold shadow-sm hover:shadow-md transition-all active:scale-95 shrink-0"
          >
            <span>Contact Support</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RefundCancellation;
