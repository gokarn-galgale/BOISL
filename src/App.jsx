import React, { useState, useMemo } from 'react';
import { Calculator, Plus, Trash2, AlertCircle, IndianRupee, CheckCircle2, ChevronRight, Download } from 'lucide-react';

export default function App() {
  const [role, setRole] = useState('RO');
  const [ctc, setCtc] = useState(22000);
  const [vehicleLoans, setVehicleLoans] = useState([
    { id: Date.now(), amount: 4500000, isDSA: true, payout: '1.25' }
  ]);
  const [crossSells, setCrossSells] = useState([
    { id: Date.now() + 1, product: 'Home Loan', amount: 2500000, isConnector: false }
  ]);

  // DSA Payout Rates & Weights
  const payoutRates = [
    { rate: '1.00', weight: 1.25, label: '1.00% + GST (125% Weight)' },
    { rate: '1.10', weight: 1.20, label: '1.10% + GST (120% Weight)' },
    { rate: '1.25', weight: 1.10, label: '1.25% + GST (110% Weight)' },
    { rate: '1.35', weight: 1.00, label: '1.35% + GST (100% Weight)' },
    { rate: '1.40', weight: 0.90, label: '1.40% + GST (90% Weight)' },
    { rate: '1.50', weight: 0.85, label: '1.50% + GST (85% Weight)' },
    { rate: '1.60', weight: 0.70, label: '1.60% + GST (70% Weight)' },
    { rate: '1.75', weight: 0.60, label: '1.75% + GST (60% Weight)' },
  ];

  const formatCurrency = (num) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  };

  const addVehicleLoan = () => {
    setVehicleLoans([
      ...vehicleLoans,
      { id: Date.now(), amount: '', isDSA: false, payout: '1.00' }
    ]);
  };

  const updateVehicleLoan = (id, field, value) => {
    setVehicleLoans(vehicleLoans.map(loan => 
      loan.id === id ? { ...loan, [field]: value } : loan
    ));
  };

  const removeVehicleLoan = (id) => {
    setVehicleLoans(vehicleLoans.filter(loan => loan.id !== id));
  };

  const addCrossSell = () => {
    setCrossSells([
      ...crossSells,
      { id: Date.now(), product: 'Home Loan', amount: '', isConnector: false }
    ]);
  };

  const updateCrossSell = (id, field, value) => {
    setCrossSells(crossSells.map(cs => 
      cs.id === id ? { ...cs, [field]: value } : cs
    ));
  };

  const removeCrossSell = (id) => {
    setCrossSells(crossSells.filter(cs => cs.id !== id));
  };

  // Core Calculations based on rules
  const calculations = useMemo(() => {
    // 1. Calculate Minimum Productivity (Threshold)
    let threshold = 0;
    if (role === 'RM') {
      threshold = ctc * 250;
    } else { // RO
      if (ctc < 20000) threshold = 3000000;
      else if (ctc <= 25000) threshold = 3500000;
      else threshold = 4000000;
    }

    // 2. Calculate Vehicle Loan Eligible Business
    let totalActualVL = 0;
    let totalEligibleVL = 0;
    
    const processedLoans = vehicleLoans.map(loan => {
      const amt = Number(loan.amount) || 0;
      const isEligible = amt >= 300000; // Minimum 3 Lakhs
      
      let weight = 1.0;
      if (isEligible) {
        totalActualVL += amt;
        if (loan.isDSA) {
          const matchedPayout = payoutRates.find(p => p.rate === loan.payout);
          if (matchedPayout) weight = matchedPayout.weight;
        }
        totalEligibleVL += amt * weight;
      }

      return {
        ...loan,
        actualAmount: amt,
        weightedAmount: isEligible ? amt * weight : 0,
        isEligible
      };
    });

    // 3. Determine Payout Slab
    let slabPercent = 0;
    if (totalEligibleVL >= 50000000) slabPercent = 0.40;
    else if (totalEligibleVL > 30000000) slabPercent = 0.35;
    else if (totalEligibleVL > 20000000) slabPercent = 0.30;
    else if (totalEligibleVL > 10000000) slabPercent = 0.25;
    else if (totalEligibleVL > 5000000) slabPercent = 0.20;
    else if (totalEligibleVL > threshold) slabPercent = 0.15;

    // 4. Calculate Vehicle Incentive
    let vehicleIncentive = 0;
    if (totalEligibleVL > threshold) {
      // Formula: (Total Eligible Business - Threshold) * Slab Percent
      vehicleIncentive = (totalEligibleVL - threshold) * (slabPercent / 100);
    }

    // 5. Calculate Cross Sell Incentive
    let crossSellIncentive = 0;
    const processedCrossSells = crossSells.map(cs => {
      const amt = Number(cs.amount) || 0;
      let inc = 0;
      let isEligible = false;
      let reason = '';

      if (cs.product === 'Home Loan') {
        if (amt >= 2000000) {
          inc = amt * (cs.isConnector ? 0.0015 : 0.0030); // 0.15% or 0.30%
          isEligible = true;
        } else { reason = 'Min size: 20L'; }
      } else if (cs.product === 'Education Loan') {
        if (amt >= 1000000) {
          inc = amt * 0.0025; // 0.25%
          isEligible = true;
        } else { reason = 'Min size: 10L'; }
      } else if (cs.product === 'MSME') {
        if (amt >= 5000000) {
          inc = amt * 0.0005; // 0.05%
          isEligible = true;
        } else { reason = 'Min size: 50L'; }
      }

      crossSellIncentive += inc;
      return { ...cs, incentive: inc, isEligible, reason, actualAmount: amt };
    });

    return {
      threshold,
      totalActualVL,
      totalEligibleVL,
      slabPercent,
      vehicleIncentive,
      crossSellIncentive,
      processedLoans,
      processedCrossSells,
      totalIncentive: vehicleIncentive + crossSellIncentive
    };
  }, [role, ctc, vehicleLoans, crossSells]);

  const exportToCSV = () => {
    let csvContent = "BOI Shareholding Limited - Incentive Report\n\n";

    csvContent += "EMPLOYEE DETAILS\n";
    csvContent += "Designation,Monthly CTC,Minimum Threshold\n";
    csvContent += `${role},${ctc},${calculations.threshold}\n\n`;

    csvContent += "VEHICLE LOANS\n";
    csvContent += "S.No,Loan Amount,Partner/DSA,Payout Slab,Weighted Amount,Eligible\n";
    calculations.processedLoans.forEach((loan, i) => {
      csvContent += `${i + 1},${loan.actualAmount},${loan.isDSA ? 'Yes' : 'No'},${loan.isDSA ? loan.payout : 'N/A'},${loan.weightedAmount},${loan.isEligible ? 'Yes' : 'No'}\n`;
    });
    csvContent += `\nTotal Actual Business,${calculations.totalActualVL}\n`;
    csvContent += `Total Eligible Business,${calculations.totalEligibleVL}\n\n`;

    csvContent += "CROSS SELLING / REFERRALS\n";
    csvContent += "S.No,Product,Amount,Connector,Eligible,Incentive\n";
    calculations.processedCrossSells.forEach((cs, i) => {
      csvContent += `${i + 1},${cs.product},${cs.actualAmount},${cs.isConnector ? 'Yes' : 'No'},${cs.isEligible ? 'Yes' : 'No'},${cs.incentive}\n`;
    });
    csvContent += `\nTotal Cross-sell Incentive,${calculations.crossSellIncentive}\n\n`;

    csvContent += "FINAL PAYOUT SUMMARY\n";
    csvContent += `Vehicle Slab %,${calculations.slabPercent.toFixed(2)}%\n`;
    csvContent += `Vehicle Incentive,${calculations.vehicleIncentive}\n`;
    csvContent += `Cross-sell Incentive,${calculations.crossSellIncentive}\n`;
    csvContent += `TOTAL INCENTIVE PAYOUT,${calculations.totalIncentive}\n`;

    // Create and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Incentive_Report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-12">
      {/* Header */}
      <header className="bg-[#007b8b] text-white p-6 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <Calculator className="w-8 h-8 text-[#ffb81c]" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">BOI Shareholding Limited</h1>
            <p className="text-teal-100 text-sm">Vehicle Loan & Cross-Sell Incentive Calculator (w.e.f 01.04.2025)</p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto mt-8 px-4 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Inputs */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Employee Details Section */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold border-b pb-2 mb-4 text-[#007b8b] flex items-center gap-2">
              <ChevronRight className="w-5 h-5"/> Employee Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Designation</label>
                <select 
                  value={role} 
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full border-slate-300 rounded-lg shadow-sm focus:border-teal-500 focus:ring-teal-500 p-2 border bg-slate-50"
                >
                  <option value="RO">Relationship Officer (RO)</option>
                  <option value="RM">Relationship Manager (RM)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Monthly CTC (₹)</label>
                <input 
                  type="number" 
                  value={ctc} 
                  onChange={(e) => setCtc(Number(e.target.value))}
                  className="w-full border-slate-300 rounded-lg shadow-sm focus:border-teal-500 focus:ring-teal-500 p-2 border bg-slate-50"
                />
              </div>
            </div>
            
            <div className="mt-4 bg-teal-50 p-3 rounded-md text-sm text-teal-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>Your calculated Minimum Productivity (Threshold) is <strong>{formatCurrency(calculations.threshold)}</strong>.</p>
            </div>
          </section>

          {/* Vehicle Loans Section */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-center border-b pb-2 mb-4">
              <h2 className="text-lg font-semibold text-[#007b8b] flex items-center gap-2">
                <ChevronRight className="w-5 h-5"/> Vehicle Loans
              </h2>
              <button 
                onClick={addVehicleLoan}
                className="text-sm bg-teal-100 text-teal-800 px-3 py-1.5 rounded-md hover:bg-teal-200 flex items-center gap-1 font-medium transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Case
              </button>
            </div>

            <div className="space-y-4">
              {vehicleLoans.map((loan, index) => {
                const isEligible = (Number(loan.amount) || 0) >= 300000;
                
                return (
                  <div key={loan.id} className={`p-4 rounded-lg border ${!isEligible && loan.amount ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-1 text-slate-400 font-medium text-sm pb-2">#{index + 1}</div>
                      
                      <div className="md:col-span-4">
                        <label className="block text-xs font-medium text-slate-500 mb-1">Loan Amount (₹)</label>
                        <input 
                          type="number" 
                          value={loan.amount}
                          placeholder="e.g. 500000"
                          onChange={(e) => updateVehicleLoan(loan.id, 'amount', e.target.value)}
                          className="w-full border-slate-300 rounded-md shadow-sm focus:border-teal-500 p-2 border text-sm"
                        />
                      </div>

                      <div className="md:col-span-2 pb-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={loan.isDSA}
                            onChange={(e) => updateVehicleLoan(loan.id, 'isDSA', e.target.checked)}
                            className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                          />
                          Partner/DSA
                        </label>
                      </div>

                      <div className="md:col-span-4">
                        {loan.isDSA && (
                          <>
                            <label className="block text-xs font-medium text-slate-500 mb-1">Dealer Payout Slab</label>
                            <select 
                              value={loan.payout}
                              onChange={(e) => updateVehicleLoan(loan.id, 'payout', e.target.value)}
                              className="w-full border-slate-300 rounded-md shadow-sm focus:border-teal-500 p-2 border text-sm"
                            >
                              {payoutRates.map(pr => (
                                <option key={pr.rate} value={pr.rate}>{pr.label}</option>
                              ))}
                            </select>
                          </>
                        )}
                      </div>

                      <div className="md:col-span-1 pb-1">
                        <button 
                          onClick={() => removeVehicleLoan(loan.id)}
                          className="text-red-500 hover:text-red-700 p-1.5 rounded-md hover:bg-red-100 transition-colors w-full flex justify-center"
                          title="Remove Case"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    
                    {!isEligible && loan.amount !== '' && (
                      <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3"/> Cases &lt; ₹3 Lakhs are not considered eligible.
                      </p>
                    )}
                  </div>
                )
              })}
              {vehicleLoans.length === 0 && (
                <p className="text-slate-500 text-sm italic text-center py-4">No vehicle loans added.</p>
              )}
            </div>
          </section>

          {/* Cross Selling / Referrals Section */}
          <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
             <div className="flex justify-between items-center border-b pb-2 mb-4">
              <h2 className="text-lg font-semibold text-[#007b8b] flex items-center gap-2">
                <ChevronRight className="w-5 h-5"/> Cross Selling / Referrals
              </h2>
              <button 
                onClick={addCrossSell}
                className="text-sm bg-teal-100 text-teal-800 px-3 py-1.5 rounded-md hover:bg-teal-200 flex items-center gap-1 font-medium transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Case
              </button>
            </div>

            <div className="space-y-4">
              {crossSells.map((cs, index) => {
                const procInfo = calculations.processedCrossSells.find(p => p.id === cs.id) || {};
                
                return (
                  <div key={cs.id} className={`p-4 rounded-lg border ${(!procInfo.isEligible && cs.amount) ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-1 text-slate-400 font-medium text-sm pb-2">#{index + 1}</div>
                      
                      <div className="md:col-span-4">
                        <label className="block text-xs font-medium text-slate-500 mb-1">Product Type</label>
                        <select 
                          value={cs.product}
                          onChange={(e) => updateCrossSell(cs.id, 'product', e.target.value)}
                          className="w-full border-slate-300 rounded-md shadow-sm focus:border-teal-500 p-2 border text-sm"
                        >
                          <option value="Home Loan">Home Loan</option>
                          <option value="Education Loan">Education Loan</option>
                          <option value="MSME">MSME</option>
                        </select>
                      </div>

                      <div className="md:col-span-4">
                        <label className="block text-xs font-medium text-slate-500 mb-1">Amount (₹)</label>
                        <input 
                          type="number" 
                          value={cs.amount}
                          placeholder="Amount"
                          onChange={(e) => updateCrossSell(cs.id, 'amount', e.target.value)}
                          className="w-full border-slate-300 rounded-md shadow-sm focus:border-teal-500 p-2 border text-sm"
                        />
                      </div>

                      <div className="md:col-span-2 pb-2">
                        {cs.product === 'Home Loan' && (
                          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer" title="If sourced through connector, 0.15% applied instead of 0.30%">
                            <input 
                              type="checkbox" 
                              checked={cs.isConnector}
                              onChange={(e) => updateCrossSell(cs.id, 'isConnector', e.target.checked)}
                              className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                            />
                            Connector?
                          </label>
                        )}
                      </div>

                      <div className="md:col-span-1 pb-1">
                        <button 
                          onClick={() => removeCrossSell(cs.id)}
                          className="text-red-500 hover:text-red-700 p-1.5 rounded-md hover:bg-red-100 transition-colors w-full flex justify-center"
                          title="Remove Case"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    {!procInfo.isEligible && cs.amount !== '' && (
                      <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3"/> Not Eligible. {procInfo.reason}
                      </p>
                    )}
                  </div>
                )
              })}
              {crossSells.length === 0 && (
                <p className="text-slate-500 text-sm italic text-center py-4">No cross-sell cases added.</p>
              )}
            </div>
          </section>

        </div>

        {/* Right Column: Final Output Card */}
        <div className="lg:col-span-1">
          <div className="bg-[#0f2c41] text-white rounded-xl shadow-lg sticky top-8 overflow-hidden">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2 text-[#ffb81c]">
                  <IndianRupee className="w-6 h-6"/> Incentive Summary
                </h2>
                <button
                  onClick={exportToCSV}
                  className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                  title="Export to Excel/CSV"
                >
                  <Download className="w-4 h-4"/>
                  <span>Export</span>
                </button>
              </div>

              <div className="space-y-4 text-sm">
                
                <div className="flex justify-between border-b border-slate-600 pb-2">
                  <span className="text-slate-300">Min. Productivity (Threshold)</span>
                  <span className="font-semibold">{formatCurrency(calculations.threshold)}</span>
                </div>
                
                <div className="flex justify-between border-b border-slate-600 pb-2">
                  <span className="text-slate-300">Total Eligible Business (VL)</span>
                  <span className="font-semibold text-teal-300">{formatCurrency(calculations.totalEligibleVL)}</span>
                </div>

                <div className="flex justify-between border-b border-slate-600 pb-2">
                  <span className="text-slate-300">Applicable Slab %</span>
                  <span className="font-semibold text-teal-300">{calculations.slabPercent.toFixed(2)}%</span>
                </div>

                <div className="bg-slate-800 rounded-lg p-4 mt-4 mb-4">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-slate-300 font-medium text-xs uppercase tracking-wider">Vehicle Incentive</span>
                    <span className="font-bold text-lg">{formatCurrency(calculations.vehicleIncentive)}</span>
                  </div>
                  {calculations.totalEligibleVL <= calculations.threshold && calculations.totalEligibleVL > 0 ? (
                    <p className="text-xs text-rose-400 mt-1 flex items-start gap-1">
                       <AlertCircle className="w-3 h-3 mt-0.5 shrink-0"/> Volume did not cross minimum threshold.
                    </p>
                  ) : calculations.totalEligibleVL > 0 && (
                     <p className="text-xs text-slate-400 mt-1 flex items-start gap-1">
                       <CheckCircle2 className="w-3 h-3 mt-0.5 shrink-0 text-emerald-400"/> Calculated on excess amount over threshold.
                    </p>
                  )}
                </div>

                <div className="bg-slate-800 rounded-lg p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-300 font-medium text-xs uppercase tracking-wider">Cross-sell Incentive</span>
                    <span className="font-bold text-lg">{formatCurrency(calculations.crossSellIncentive)}</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Total Footer */}
            <div className="bg-[#ffb81c] p-6 text-[#0f2c41]">
               <p className="text-sm font-semibold uppercase tracking-widest opacity-80 mb-1">Total Payout Amount</p>
               <h3 className="text-4xl font-extrabold tracking-tight">
                 {formatCurrency(calculations.totalIncentive)}
               </h3>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
