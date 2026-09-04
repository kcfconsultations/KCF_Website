// Interactive Simulator Scenarios
export const simulatorCases = [
  {
    id: 'voltdrive',
    client: 'VoltDrive EV Charging',
    industry: 'CleanTech / Infrastructure',
    difficulty: 'Senior Consultant Level',
    problem: 'VoltDrive expanded to 350 urban stations, but station operating margin plummeted from +18% to -4% over the last two quarters despite high vehicle footfall.',
    steps: [
      {
        question: 'Step 1: How do you structure the initial root-cause diagnosis using a MECE framework?',
        options: [
          {
            text: 'Launch an aggressive digital marketing & voucher campaign immediately to boost volume.',
            correct: false,
            feedback: 'Premature recommendation without diagnosing revenue vs. cost drivers first.'
          },
          {
            text: 'Deconstruct Operating Margin into Revenue Drivers (Utilization Rate × Tariff/kWh) vs. Cost Drivers (Grid Peak Electricity Fees + Maintenance Downtime).',
            correct: true,
            feedback: 'Spot on! This isolates price, volume, variable electricity demand surcharges, and fixed hardware maintenance.'
          },
          {
            text: 'Lay off 50% of the maintenance team to quickly cut fixed operating expenses.',
            correct: false,
            feedback: 'Dangerous! Cutting maintenance increases charger downtime and exacerbates driver churn.'
          }
        ]
      },
      {
        question: 'Step 2: Analysis shows Station Utilization is steady at 65%, but electricity peak-demand surcharges surged by 42%. What is your strategic hypothesis?',
        options: [
          {
            text: 'Drivers are charging primarily during local utility peak hours (4 PM - 9 PM), triggering steep surge tariffs that VoltDrive absorbs.',
            correct: true,
            feedback: 'Exact analytical insight. Peak demand charges from local utilities are eroding unit margins.'
          },
          {
            text: 'VoltDrive should immediately shut down stations during the evening hours.',
            correct: false,
            feedback: 'Turning off chargers during peak driver demand destroys customer trust and market share.'
          },
          {
            text: 'VoltDrive should exit all 350 locations and sell hardware assets.',
            correct: false,
            feedback: 'Overreaction without testing operational or pricing levers.'
          }
        ]
      },
      {
        question: 'Step 3: What actionable, high-ROI solution do you present to the Board of Directors?',
        options: [
          {
            text: 'Deploy on-site Battery Energy Storage Systems (BESS) for peak shaving + introduce dynamic off-peak driver pricing incentives.',
            correct: true,
            feedback: 'Outstanding! BESS shaves demand spikes by 35% and dynamic pricing shifts 20% of charging to green off-peak hours, returning margins to +22%.'
          },
          {
            text: 'Double the charging price across all hours immediately.',
            correct: false,
            feedback: 'Elasticity analysis indicates a 2x price hike causes 45% driver churn to rival networks.'
          }
        ]
      }
    ]
  },
  {
    id: 'fintech',
    client: 'NeoPay Digital Banking',
    industry: 'FinTech / Payments',
    difficulty: 'Engagement Manager Level',
    problem: 'NeoPay acquired 2.4M users across Southeast Asia, but customer acquisition cost (CAC) jumped from $14 to $48 while 90-day retention fell to 19%.',
    steps: [
      {
        question: 'Step 1: Which cohort metric should you investigate first to pinpoint the leak?',
        options: [
          {
            text: 'Analyze channel-specific CAC vs. 90-day LTV and user onboarding drop-off funnels by acquisition source.',
            correct: true,
            feedback: 'Correct! Paid influencer ads brought low-intent bounty seekers who uninstalled after collecting sign-up bonuses.'
          },
          {
            text: 'Spend more budget on nationwide television advertising.',
            correct: false,
            feedback: 'This accelerates cash burn without fixing the funnel leak.'
          }
        ]
      },
      {
        question: 'Step 2: You discover that organic referral users have a 4.2x higher 6-month retention than paid ad users. What is your recommendation?',
        options: [
          {
            text: 'Reallocate 60% of paid ad spend into high-utility merchant cashback loops and peer-to-peer split bill referral rewards.',
            correct: true,
            feedback: 'Excellent strategic shift. Organic viral coefficient k-factor improves to 1.35 and CAC drops by 58%.'
          },
          {
            text: 'Eliminate all merchant partnerships and focus purely on crypto trading.',
            correct: false,
            feedback: 'Shifting to high-volatility products alienates the core digital banking user base.'
          }
        ]
      }
    ]
  }
];

// Real Client Case Studies Archive
export const caseStudies = [
  {
    id: 1,
    title: 'Enterprise SaaS Pricing & Market Expansion',
    client: 'Series B AI Data Platform',
    industry: 'Enterprise Software / AI',
    metric: '+38% Net Revenue Retention',
    overview: 'Restructured usage-based tier pricing, formulated sales playbooks for Fortune 500 procurement, and eliminated 22% customer drop-off.',
    tags: ['Pricing Architecture', 'GTM Strategy', 'B2B Enterprise'],
    impact: [
      'Shifted 40% of customer base to annual committed contracts',
      'Expanded Average Contract Value (ACV) by $45,000',
      'Delivered strategic pitch deck to Board of Directors & Lead VC'
    ]
  },
  {
    id: 2,
    title: 'Sustainable Energy Grid & Storage Optimization',
    client: 'CleanTech Infrastructure Firm',
    industry: 'Renewables & Utilities',
    metric: '$1.4M Annualized Cost Savings',
    overview: 'Modeled dynamic regional electricity tariffs, designed battery storage peak-shaving strategies, and negotiated pro-forma utility agreements.',
    tags: ['Unit Economics', 'Operational Turnaround', 'CleanTech'],
    impact: [
      'Prevented peak surge penalty fees across 120 urban hubs',
      'Shortened hardware payback period from 4.2 to 2.6 years',
      'Adopted as standard corporate operating blueprint'
    ]
  },
  {
    id: 3,
    title: 'National Digital Skilling & Career Placement Model',
    client: 'Non-Profit EdTech Alliance',
    industry: 'Social Impact & Education',
    metric: '14,000+ Students Upskilled',
    overview: 'Conducted cross-state baseline labor surveys, streamlined employer interview pathways, and structured low-cost credentialing curricula.',
    tags: ['Social Impact', 'Public Sector', 'Scaling Model'],
    impact: [
      '82% verified job placement within 90 days of graduation',
      'Secured $1.2M multi-year foundation grant',
      'Expanded organizational footprint across 6 regional state chapters'
    ]
  },
  {
    id: 4,
    title: 'Omnichannel Retail Supply Chain & Inventory Turnaround',
    client: 'D2C Consumer Brands Group',
    industry: 'Retail & Consumer Goods',
    metric: '-26% Working Capital Tied Up',
    overview: 'Engineered automated safety stock algorithms across 8 regional fulfilment centers, reducing stockouts by 34% during peak festive quarter.',
    tags: ['Supply Chain', 'Inventory Economics', 'Operations'],
    impact: [
      'Reduced lead times from 5.4 days to 1.8 days nationwide',
      'Eliminated $680,000 in seasonal dead-stock write-downs',
      'Enhanced gross margin by 310 basis points'
    ]
  }
];
