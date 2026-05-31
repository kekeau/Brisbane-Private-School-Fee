import { useState, useEffect, useMemo } from 'react';
import { supabase, School, SchoolFee, FeeDiscount } from './lib/supabase';
import {
  Search,
  GraduationCap,
  Building2,
 Calculator,
  Users,
  BookOpen,
  DollarSign,
  TrendingDown,
  ExternalLink,
  ChevronDown,
  X,
  Plus,
  Home,
  Info,
} from 'lucide-react';

type SchoolType = 'GPS' | 'Independent' | 'Catholic' | 'All';

function App() {
  const [schools, setSchools] = useState<School[]>([]);
  const [fees, setFees] = useState<SchoolFee[]>([]);
  const [discounts, setDiscounts] = useState<FeeDiscount[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<SchoolType>('All');
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [selectedYear, setSelectedYear] = useState('Year 7');
  const [includeBoarding, setIncludeBoarding] = useState(false);
  const [applySiblingDiscount, setApplySiblingDiscount] = useState(false);
  const [applyEarlyPaymentDiscount, setApplyEarlyPaymentDiscount] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSchools, setCompareSchools] = useState<School[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [schoolsRes, feesRes, discountsRes] = await Promise.all([
        supabase.from('schools').select('*').order('name'),
        supabase.from('school_fees').select('*'),
        supabase.from('fee_discounts').select('*'),
      ]);

      if (schoolsRes.data) setSchools(schoolsRes.data);
      if (feesRes.data) setFees(feesRes.data);
      if (discountsRes.data) setDiscounts(discountsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredSchools = useMemo(() => {
    return schools.filter((school) => {
      const matchesSearch = school.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        school.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = selectedType === 'All' || school.type === selectedType;
      return matchesSearch && matchesType;
    });
  }, [schools, searchQuery, selectedType]);

  const yearLevels = useMemo(() => {
    const years = new Set<string>();
    fees.forEach((fee) => years.add(fee.year_level));
    const order = ['Prep', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12'];
    return order.filter((y) => years.has(y));
  }, [fees]);

  const schoolFees = useMemo(() => {
    if (!selectedSchool) return null;
    return fees.filter((f) => f.school_id === selectedSchool.id);
  }, [selectedSchool, fees]);

  const schoolDiscounts = useMemo(() => {
    if (!selectedSchool) return [];
    return discounts.filter((d) => d.school_id === selectedSchool.id);
  }, [selectedSchool, discounts]);

  const currentFee = useMemo(() => {
    if (!schoolFees) return null;
    return schoolFees.find((f) => f.year_level === selectedYear);
  }, [schoolFees, selectedYear]);

  const availableYearLevelsForSchool = useMemo(() => {
    if (!schoolFees) return [];
    return schoolFees.map((f) => f.year_level);
  }, [schoolFees]);

  const calculateTotal = (fee: SchoolFee | null | undefined, boarding: boolean, sibling: boolean, earlyPayment: boolean) => {
    if (!fee) return 0;
    let total = fee.tuition_fee + fee.technology_levy + fee.building_fund + fee.general_levy;
    if (boarding && fee.boarding_fee) {
      total += fee.boarding_fee;
    }

    let totalDiscount = 0;
    if (sibling) {
      const siblingDiscount = schoolDiscounts.find((d) => d.discount_type === 'sibling');
      if (siblingDiscount) {
        totalDiscount += siblingDiscount.discount_percentage;
      }
    }
    if (earlyPayment) {
      const earlyDiscount = schoolDiscounts.find((d) => d.discount_type === 'early_payment');
      if (earlyDiscount) {
        totalDiscount += earlyDiscount.discount_percentage;
      }
    }

    if (totalDiscount > 0) {
      total = total * (1 - totalDiscount / 100);
    }

    return total;
  };

  const totalFee = calculateTotal(currentFee, includeBoarding, applySiblingDiscount, applyEarlyPaymentDiscount);

  const handleAddToCompare = (school: School) => {
    if (compareSchools.find((s) => s.id === school.id)) return;
    if (compareSchools.length >= 3) return;
    setCompareSchools([...compareSchools, school]);
  };

  const handleRemoveFromCompare = (schoolId: string) => {
    setCompareSchools(compareSchools.filter((s) => s.id !== schoolId));
  };

  const getSchoolTypeColor = (type: School['type']) => {
    switch (type) {
      case 'GPS':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'Independent':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Catholic':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSchoolTypeBadge = (type: School['type']) => {
    return (
      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full border ${getSchoolTypeColor(type)}`}>
        {type}
      </span>
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency: 'AUD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 text-lg">Loading school data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Brisbane Private School 2026 Fee Estimator</h1>
                <p className="text-sm text-slate-500">Compare school fees across Queensland</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCompareMode(!compareMode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  compareMode
                    ? 'bg-teal-600 text-white shadow-lg'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Plus className="w-4 h-4" />
                Compare Schools
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Compare Bar */}
        {compareMode && compareSchools.length > 0 && (
          <div className="mb-8 bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-4">
              <h3 className="text-white font-semibold">Schools to Compare ({compareSchools.length}/3)</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {compareSchools.map((school) => (
                  <div key={school.id} className="flex items-center justify-between bg-slate-50 rounded-xl p-4">
                    <div>
                      <p className="font-medium text-slate-900">{school.name}</p>
                      <p className="text-sm text-slate-500">{school.location}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveFromCompare(school.id)}
                      className="p-1 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <X className="w-5 h-5 text-slate-500" />
                    </button>
                  </div>
                ))}
              </div>
              {compareSchools.length > 1 && (
                <button
                  onClick={() => {
                    setSelectedSchool(null);
                  }}
                  className="mt-4 w-full bg-teal-600 text-white py-3 rounded-xl font-medium hover:bg-teal-700 transition-colors"
                >
                  View Comparison Table
                </button>
              )}
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* School Selection Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Search and Filter */}
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Search className="w-5 h-5 text-teal-600" />
                Find a School
              </h2>
              <div className="space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search by name or location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                  />
                  <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-2">School Type</label>
                  <div className="flex flex-wrap gap-2">
                    {(['All', 'GPS', 'Independent', 'Catholic'] as SchoolType[]).map((type) => (
                      <button
                        key={type}
                        onClick={() => setSelectedType(type)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          selectedType === type
                            ? 'bg-teal-600 text-white shadow-md'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Schools List */}
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
              <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 py-4">
                <h2 className="text-white font-semibold flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  Schools ({filteredSchools.length})
                </h2>
              </div>
              <div className="max-h-[calc(100vh-500px)] overflow-y-auto">
                {filteredSchools.map((school) => (
                  <button
                    key={school.id}
                    onClick={() => setSelectedSchool(school)}
                    className={`w-full text-left px-6 py-4 border-b border-slate-100 hover:bg-slate-50 transition-all flex items-center justify-between group ${
                      selectedSchool?.id === school.id ? 'bg-teal-50 border-l-4 border-l-teal-600' : ''
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-slate-900">{school.name}</p>
                        {school.boarding && (
                          <Home className="w-4 h-4 text-amber-500" title="Boarding available" />
                        )}
                      </div>
                      <p className="text-sm text-slate-500">{school.location}</p>
                      <div className="mt-2">{getSchoolTypeBadge(school.type)}</div>
                    </div>
                    <ChevronDown className="w-5 h-5 text-slate-400 group-hover:text-slate-600 rotate-[-90deg] transition-transform" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Calculator Panel */}
          <div className="lg:col-span-2">
            {selectedSchool ? (
              <div className="space-y-6">
                {/* School Info */}
                <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">{selectedSchool.name}</h2>
                      <div className="flex items-center gap-3 mb-3">
                        {getSchoolTypeBadge(selectedSchool.type)}
                        <span className="text-slate-500">{selectedSchool.location}</span>
                      </div>
                      <p className="text-slate-600">Year Levels: {selectedSchool.year_levels}</p>
                    </div>
                    {selectedSchool.website && (
                      <a
                        href={selectedSchool.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 text-sm transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Website
                      </a>
                    )}
                  </div>

                  {selectedSchool.boarding && (
                    <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                      <Home className="w-5 h-5 text-amber-600" />
                      <span className="text-amber-800 text-sm font-medium">Boarding facilities available</span>
                    </div>
                  )}
                </div>

                {/* Fee Calculator */}
                <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
                  <div className="bg-gradient-to-r from-teal-600 to-teal-500 px-8 py-6">
                    <h3 className="text-xl font-semibold text-white flex items-center gap-3">
                      <Calculator className="w-6 h-6" />
                      Fee Calculator
                    </h3>
                  </div>

                  <div className="p-8 space-y-6">
                    {/* Year Level Selection */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-3">
                        Select Year Level
                      </label>
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                        {yearLevels.map((year) => {
                          const isAvailable = availableYearLevelsForSchool.includes(year);
                          return (
                            <button
                              key={year}
                              onClick={() => isAvailable && setSelectedYear(year)}
                              disabled={!isAvailable}
                              className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                selectedYear === year
                                  ? 'bg-teal-600 text-white shadow-md'
                                  : isAvailable
                                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  : 'bg-slate-50 text-slate-300 cursor-not-allowed'
                              }`}
                            >
                              {year}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Options */}
                    <div className="grid md:grid-cols-2 gap-4">
                      {selectedSchool.boarding && currentFee?.boarding_fee && currentFee.boarding_fee > 0 && (
                        <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors border-2 border-transparent has-[:checked]:border-teal-500 has-[:checked]:bg-teal-50">
                          <input
                            type="checkbox"
                            checked={includeBoarding}
                            onChange={(e) => setIncludeBoarding(e.target.checked)}
                            className="w-5 h-5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <div>
                            <p className="font-medium text-slate-900">Include Boarding</p>
                            <p className="text-sm text-slate-500">
                              {formatCurrency(currentFee.boarding_fee)} per year
                            </p>
                          </div>
                          <Home className="w-5 h-5 text-amber-500 ml-auto" />
                        </label>
                      )}

                      {schoolDiscounts.find((d) => d.discount_type === 'sibling') && (
                        <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors border-2 border-transparent has-[:checked]:border-teal-500 has-[:checked]:bg-teal-50">
                          <input
                            type="checkbox"
                            checked={applySiblingDiscount}
                            onChange={(e) => setApplySiblingDiscount(e.target.checked)}
                            className="w-5 h-5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <div>
                            <p className="font-medium text-slate-900">Sibling Discount</p>
                            <p className="text-sm text-slate-500">
                              {schoolDiscounts.find((d) => d.discount_type === 'sibling')?.discount_percentage}% off
                            </p>
                          </div>
                          <Users className="w-5 h-5 text-teal-500 ml-auto" />
                        </label>
                      )}

                      {schoolDiscounts.find((d) => d.discount_type === 'early_payment') && (
                        <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors border-2 border-transparent has-[:checked]:border-teal-500 has-[:checked]:bg-teal-50">
                          <input
                            type="checkbox"
                            checked={applyEarlyPaymentDiscount}
                            onChange={(e) => setApplyEarlyPaymentDiscount(e.target.checked)}
                            className="w-5 h-5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <div>
                            <p className="font-medium text-slate-900">Early Payment Discount</p>
                            <p className="text-sm text-slate-500">
                              {schoolDiscounts.find((d) => d.discount_type === 'early_payment')?.discount_percentage}% off
                            </p>
                          </div>
                          <TrendingDown className="w-5 h-5 text-green-500 ml-auto" />
                        </label>
                      )}
                    </div>

                    {/* Fee Breakdown */}
                    {currentFee && (
                      <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 space-y-4">
                        <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-teal-600" />
                          Fee Breakdown for {selectedYear} (2026)
                        </h4>

                        <div className="space-y-3">
                          <div className="flex justify-between items-center py-2 border-b border-slate-200">
                            <span className="text-slate-600">Tuition Fee</span>
                            <span className="font-semibold text-slate-900">{formatCurrency(currentFee.tuition_fee)}</span>
                          </div>

                          {includeBoarding && currentFee.boarding_fee > 0 && (
                            <div className="flex justify-between items-center py-2 border-b border-slate-200">
                              <span className="text-slate-600">Boarding Fee</span>
                              <span className="font-semibold text-slate-900">{formatCurrency(currentFee.boarding_fee)}</span>
                            </div>
                          )}

                          {currentFee.technology_levy > 0 && (
                            <div className="flex justify-between items-center py-2 border-b border-slate-200">
                              <span className="text-slate-600">Technology Levy</span>
                              <span className="font-semibold text-slate-900">{formatCurrency(currentFee.technology_levy)}</span>
                            </div>
                          )}

                          {currentFee.building_fund > 0 && (
                            <div className="flex justify-between items-center py-2 border-b border-slate-200">
                              <span className="text-slate-600">Building Fund</span>
                              <span className="font-semibold text-slate-900">{formatCurrency(currentFee.building_fund)}</span>
                            </div>
                          )}

                          {currentFee.general_levy > 0 && (
                            <div className="flex justify-between items-center py-2 border-b border-slate-200">
                              <span className="text-slate-600">General Levy</span>
                              <span className="font-semibold text-slate-900">{formatCurrency(currentFee.general_levy)}</span>
                            </div>
                          )}
                        </div>

                        {(applySiblingDiscount || applyEarlyPaymentDiscount) && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
                            <div className="flex items-center gap-2 text-green-800 font-medium mb-2">
                              <TrendingDown className="w-5 h-5" />
                              Discounts Applied
                            </div>
                            {applySiblingDiscount && schoolDiscounts.find((d) => d.discount_type === 'sibling') && (
                              <p className="text-sm text-green-700">
                                Sibling Discount: -{schoolDiscounts.find((d) => d.discount_type === 'sibling')!.discount_percentage}%
                              </p>
                            )}
                            {applyEarlyPaymentDiscount && schoolDiscounts.find((d) => d.discount_type === 'early_payment') && (
                              <p className="text-sm text-green-700">
                                Early Payment: -{schoolDiscounts.find((d) => d.discount_type === 'early_payment')!.discount_percentage}%
                              </p>
                            )}
                          </div>
                        )}

                        {/* Total */}
                        <div className="bg-gradient-to-r from-teal-600 to-teal-500 rounded-xl p-6 mt-6">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-teal-100 text-sm">Annual Total</p>
                              <p className="text-3xl font-bold text-white">{formatCurrency(totalFee)}</p>
                            </div>
                            <DollarSign className="w-12 h-12 text-white/30" />
                          </div>
                          <p className="text-teal-100 text-sm mt-2">
                            Term payment: {formatCurrency(totalFee / 4)}
                          </p>
                        </div>
                      </div>
                    )}

                    {!currentFee && (
                      <div className="bg-slate-50 rounded-xl p-8 text-center">
                        <Info className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-500">
                          No fee data available for {selectedYear} at this school.
                          Please select another year level.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-12 text-center">
                <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Select a School</h3>
                <p className="text-slate-500">
                  Choose a Queensland private school from the list to view their fee structure and calculate annual costs.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer with Disclaimer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900 mb-1">Disclaimer</p>
                <p className="text-sm text-amber-800">
                  All figures are estimates based on publicly available school fee schedules.
                  Please confirm final fees directly with the school before making enrolment decisions.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <GraduationCap className="w-5 h-5" />
              <span>Brisbane Private School 2026 Fee Estimator</span>
            </div>
            <p className="text-sm text-slate-400">
              Fee data is indicative only. Contact schools for current pricing.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
