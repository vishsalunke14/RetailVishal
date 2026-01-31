import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Modal, Platform, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import Footer from '../../components/App_Components/Footer';
import Header from '../../components/App_Components/header';
import { getUserData, type UserData } from '../../utils/auth';
import {getSalesByUser, getSalesWithBills, type SaleData} from '../../services/salesStorage';
import Svg, { Polyline, Circle, Line, Rect, Text as SvgText, Path, G } from 'react-native-svg';

const Dashboard: React.FC = () => {
  const [user, setUser] = React.useState<UserData | null>(null);
  const [sales, setSales] = React.useState<SaleData[]>([]);
  const [currentMonthTotal, setCurrentMonthTotal] = React.useState<number>(0);
  const [prevMonthTotal, setPrevMonthTotal] = React.useState<number>(0);
  const [lastMonths, setLastMonths] = React.useState<Array<{ label: string; total: number }>>([]);
  const [todaySales, setTodaySales] = React.useState<{ count: number; amount: number }>({ count: 0, amount: 0 });
  const [weekSales, setWeekSales] = React.useState<{ count: number; amount: number }>({ count: 0, amount: 0 });
  const [totalStats, setTotalStats] = React.useState<{ count: number; amount: number }>({ count: 0, amount: 0 });
  const [paymentBreakdown, setPaymentBreakdown] = React.useState<{ cash: number; credit: number }>({ cash: 0, credit: 0 });
  const [averageTransaction, setAverageTransaction] = React.useState<number>(0);
  const [recentSales, setRecentSales] = React.useState<SaleData[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  
  // Graph filter states
  const [graphView, setGraphView] = React.useState<'months' | 'weeks' | 'days' | 'custom'>('months');
  const [showGraphModal, setShowGraphModal] = React.useState<boolean>(false);
  const [showStartDatePicker, setShowStartDatePicker] = React.useState<boolean>(false);
  const [showEndDatePicker, setShowEndDatePicker] = React.useState<boolean>(false);
  const [customStartDate, setCustomStartDate] = React.useState<Date>(new Date());
  const [customEndDate, setCustomEndDate] = React.useState<Date>(new Date());
  const [graphData, setGraphData] = React.useState<Array<{ label: string; total: number }>>([]);

  // Simple pulse animation for stat icons
  const iconPulse = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(iconPulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(iconPulse, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [iconPulse]);

  const iconScale = iconPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  React.useEffect(() => {
    (async () => {
      const ud = await getUserData();
      setUser(ud);
      if (ud?.id) {
        try {
          const list = await getSalesWithBills(String(ud.id));
          setSales(list);
          calculateTotals(list);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    })();
  }, []);

  const parseAmount = (val?: string) => {
    const num = parseFloat(val || '0');
    return isNaN(num) ? 0 : num;
  };

  const calculateTotals = (list: SaleData[]) => {
    const now = new Date();
    const makeLabel = (d: Date) => d.toLocaleString('en-US', { month: 'short' });
    const sumFor = (y: number, m: number) =>
      list.reduce((sum, s) => {
        const d = new Date(s.date);
        if (!isNaN(d.getTime()) && d.getFullYear() === y && d.getMonth() === m) {
          return sum + parseAmount(s.totalAmount);
        }
        return sum;
      }, 0);

    const months: Array<{ label: string; total: number }> = [];
    for (let offset = -5; offset <= 0; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const total = sumFor(d.getFullYear(), d.getMonth());
      months.push({ label: makeLabel(d), total });
    }
    setLastMonths(months);
    const cur = months[months.length - 1]?.total || 0;
    const prev = months[months.length - 2]?.total || 0;
    setCurrentMonthTotal(cur);
    setPrevMonthTotal(prev);

    // Calculate today's sales
    const today = now.toISOString().split('T')[0];
    const todayData = list.filter(s => s.date === today);
    const todayAmount = todayData.reduce((sum, s) => sum + parseAmount(s.totalAmount), 0);
    setTodaySales({ count: todayData.length, amount: todayAmount });

    // Calculate this week's sales
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    const weekData = list.filter(s => {
      const saleDate = new Date(s.date);
      return saleDate >= weekStart && saleDate <= weekEnd;
    });
    const weekAmount = weekData.reduce((sum, s) => sum + parseAmount(s.totalAmount), 0);
    setWeekSales({ count: weekData.length, amount: weekAmount });

    // Calculate total stats
    const totalAmount = list.reduce((sum, s) => sum + parseAmount(s.totalAmount), 0);
    setTotalStats({ count: list.length, amount: totalAmount });

    // Calculate payment breakdown
    const cashSales = list.filter(s => s.paymentMode === 'Cash');
    const creditSales = list.filter(s => s.paymentMode === 'Credit');
    const cashAmount = cashSales.reduce((sum, s) => sum + parseAmount(s.totalAmount), 0);
    const creditAmount = creditSales.reduce((sum, s) => sum + parseAmount(s.totalAmount), 0);
    setPaymentBreakdown({ cash: cashAmount, credit: creditAmount });

    // Calculate average transaction
    const avg = list.length > 0 ? totalAmount / list.length : 0;
    setAverageTransaction(avg);

    // Get recent sales (last 5)
    const sorted = [...list].sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    });
    setRecentSales(sorted.slice(0, 5));
    
    // Initialize graph data with months
    updateGraphData(list, 'months');
  };
  
  const updateGraphData = (list: SaleData[], view: 'months' | 'weeks' | 'days' | 'custom') => {
    const now = new Date();
    const parseAmount = (val?: string) => {
      const num = parseFloat(val || '0');
      return isNaN(num) ? 0 : num;
    };
    
    let data: Array<{ label: string; total: number }> = [];
    
    if (view === 'months') {
      const makeLabel = (d: Date) => d.toLocaleString('en-US', { month: 'short' });
      const sumFor = (y: number, m: number) =>
        list.reduce((sum, s) => {
          const d = new Date(s.date);
          if (!isNaN(d.getTime()) && d.getFullYear() === y && d.getMonth() === m) {
            return sum + parseAmount(s.totalAmount);
          }
          return sum;
        }, 0);
      
      for (let offset = -5; offset <= 0; offset++) {
        const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
        const total = sumFor(d.getFullYear(), d.getMonth());
        data.push({ label: makeLabel(d), total });
      }
    } else if (view === 'weeks') {
      // Last 6 weeks
      for (let i = 5; i >= 0; i--) {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - (now.getDay() + i * 7));
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        
        const weekTotal = list.reduce((sum, s) => {
          const saleDate = new Date(s.date);
          if (saleDate >= weekStart && saleDate <= weekEnd) {
            return sum + parseAmount(s.totalAmount);
          }
          return sum;
        }, 0);
        
        const weekLabel = `W${i + 1}`;
        data.push({ label: weekLabel, total: weekTotal });
      }
    } else if (view === 'days') {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const day = new Date(now);
        day.setDate(now.getDate() - i);
        day.setHours(0, 0, 0, 0);
        const dayEnd = new Date(day);
        dayEnd.setHours(23, 59, 59, 999);
        
        const dayTotal = list.reduce((sum, s) => {
          const saleDate = new Date(s.date);
          if (saleDate >= day && saleDate <= dayEnd) {
            return sum + parseAmount(s.totalAmount);
          }
          return sum;
        }, 0);
        
        const dayLabel = day.toLocaleDateString('en-US', { weekday: 'short' });
        data.push({ label: dayLabel, total: dayTotal });
      }
    } else if (view === 'custom') {
      // Group by day in custom range
      const start = new Date(customStartDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(customEndDate);
      end.setHours(23, 59, 59, 999);
      
      // Calculate total days in range
      const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      
      // Limit to 30 days for better display
      const maxDays = 30;
      const daysToShow = totalDays > maxDays ? maxDays : totalDays;
      
      // Filter sales in range
      const filtered = list.filter(s => {
        const saleDate = new Date(s.date);
        saleDate.setHours(0, 0, 0, 0);
        return saleDate >= start && saleDate <= end;
      });
      
      // Group by day
      const dayMap = new Map<string, number>();
      filtered.forEach(sale => {
        const date = new Date(sale.date);
        date.setHours(0, 0, 0, 0);
        const dateKey = date.toISOString().split('T')[0];
        const existing = dayMap.get(dateKey) || 0;
        dayMap.set(dateKey, existing + parseAmount(sale.totalAmount));
      });
      
      // Create data for all days in range (or last N days if range is too large)
      const dayData: Array<{ label: string; total: number; date: Date }> = [];
      const daysDifference = totalDays;
      const startDay = totalDays > maxDays ? end : start;
      
      for (let i = 0; i < daysToShow; i++) {
        const currentDate = new Date(startDay);
        if (totalDays > maxDays) {
          // Show last N days
          currentDate.setDate(startDay.getDate() - (daysToShow - 1 - i));
        } else {
          // Show all days in range
          currentDate.setDate(start.getDate() + i);
        }
        currentDate.setHours(0, 0, 0, 0);
        const dateKey = currentDate.toISOString().split('T')[0];
        const total = dayMap.get(dateKey) || 0;
        
        dayData.push({
          date: new Date(currentDate),
          label: currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          total
        });
      }
      
      data = dayData.map(d => ({
        label: d.label,
        total: d.total
      }));
    }
    
    setGraphData(data);
  };
  
  React.useEffect(() => {
    if (sales.length > 0) {
      updateGraphData(sales, graphView);
    }
  }, [graphView, sales, customStartDate, customEndDate]);

  const formatCurrency = (n: number) => `₹ ${n.toFixed(2)}`;

  const growthPct = React.useMemo(() => {
    if (prevMonthTotal <= 0 && currentMonthTotal > 0) return 100;
    if (prevMonthTotal <= 0) return 0;
    return Math.round(((currentMonthTotal - prevMonthTotal) / prevMonthTotal) * 100);
  }, [currentMonthTotal, prevMonthTotal]);

  const monthLabel = (idx: number) => lastMonths[idx]?.label || '';

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const handleProfileNavigation = () => {
    router.push('/User-pages/Profile' as any);
  };

  // Helper function to create pie chart path
  const createPieSlice = (centerX: number, centerY: number, radius: number, startAngle: number, endAngle: number) => {
    const start = {
      x: centerX + radius * Math.cos(startAngle),
      y: centerY + radius * Math.sin(startAngle)
    };
    const end = {
      x: centerX + radius * Math.cos(endAngle),
      y: centerY + radius * Math.sin(endAngle)
    };
    const largeArcFlag = endAngle - startAngle > Math.PI ? 1 : 0;
    
    return [
      `M ${centerX} ${centerY}`,
      `L ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
      'Z'
    ].join(' ');
  };

  const renderChart = (data: Array<{ label: string; total: number }>, isFullSize: boolean) => {
    if (data.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Ionicons name="pie-chart-outline" size={48} color="#ccc" />
          <Text style={styles.emptyChartText}>No data available</Text>
        </View>
      );
    }
    
    // Filter out zero values for better visualization
    const nonZeroData = data.filter(d => d.total > 0);
    if (nonZeroData.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Ionicons name="pie-chart-outline" size={48} color="#ccc" />
          <Text style={styles.emptyChartText}>No sales data</Text>
        </View>
      );
    }
    
    const screenWidth = Dimensions.get('window').width;
    const screenHeight = Dimensions.get('window').height;
    
    // Calculate dimensions for pie chart - optimized for mobile
    const containerWidth = isFullSize ? screenWidth - 32 : screenWidth - 24;
    const padding = isFullSize ? 12 : 12;
    const chartHeight = isFullSize ? Math.min(380, screenHeight * 0.45) : 240;
    
    // Pie chart dimensions - smaller for mini view, optimized for modal
    const availableWidth = containerWidth - (padding * 2);
    const pieRadius = isFullSize 
      ? Math.min((availableWidth * 0.38), 95) // Adjusted for modal
      : Math.min((availableWidth * 0.28), 65); // Even smaller for mini
    
    // Center position within SVG
    const svgSize = pieRadius * 2 + 10;
    const centerX = svgSize / 2;
    const centerY = svgSize / 2;
    
    // Calculate total for percentage calculation
    const total = nonZeroData.reduce((sum, item) => sum + item.total, 0);
    
    // Color palette for pie segments - diverse and visually appealing
    const colors = [
      '#4CAF50', // Green - for positive/success
      '#2196F3', // Blue - professional
      '#FF9800', // Orange - vibrant
      '#9C27B0', // Purple - distinct
      '#00BCD4', // Cyan - fresh
      '#FF5722', // Deep Orange - warm
      '#795548', // Brown - earthy
      '#607D8B', // Blue Grey - neutral
      '#E91E63', // Pink - soft
      '#3F51B5', // Indigo - deep
      '#009688', // Teal - modern
      '#8BC34A', // Light Green - fresh
    ];
    
    // Calculate pie slices
    let currentAngle = -Math.PI / 2; // Start from top
    const pieSlices = nonZeroData.map((item, index) => {
      const percentage = item.total / total;
      const sliceAngle = percentage * 2 * Math.PI;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sliceAngle;
      
      currentAngle = endAngle;
      
      return {
        ...item,
        startAngle,
        endAngle,
        percentage,
        color: colors[index % colors.length],
        path: createPieSlice(centerX, centerY, pieRadius, startAngle, endAngle)
      };
    });
    
    return (
      <View
        style={[
          styles.pieChartContainer,
          {
            width: containerWidth,
            minHeight: chartHeight,
            // In modal and mini view, stack pie and legend vertically
            flexDirection: 'column',
            padding: padding,
            alignItems: 'center',
            justifyContent: 'center',
          },
        ]}
      >
            {/* Pie Chart */}
            {pieSlices.length === 1 ? (
              // Single data point - show full circle with text
              <View style={[styles.pieChartWrapper, {
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: isFullSize ? 0 : 12
              }]}>
                <Svg width={svgSize} height={svgSize}>
                  <Circle
                    cx={centerX}
                    cy={centerY}
                    r={pieRadius}
                    fill={pieSlices[0].color}
                  />
                  {isFullSize && (
                    <>
                      <Circle
                        cx={centerX}
                        cy={centerY}
                        r={pieRadius * 0.4}
                        fill="#fff"
                      />
                      <SvgText
                        x={centerX}
                        y={centerY - 5}
                        fontSize={14}
                        fill="#1a1a1a"
                        fontWeight="700"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                      >
                        {pieSlices[0].label}
                      </SvgText>
                      <SvgText
                        x={centerX}
                        y={centerY + 10}
                        fontSize={12}
                        fill="#666"
                        fontWeight="600"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                      >
                        {((pieSlices[0].percentage * 100).toFixed(1))}%
                      </SvgText>
                    </>
                  )}
                </Svg>
              </View>
            ) : (
              // Multiple data points - show pie chart
              <View style={[styles.pieChartWrapper, {
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: isFullSize ? 0 : 12
              }]}>
                <Svg width={svgSize} height={svgSize}>
                  {pieSlices.map((slice, index) => (
                    <Path
                      key={`slice-${index}`}
                      d={slice.path}
                      fill={slice.color}
                      stroke="#fff"
                      strokeWidth={isFullSize ? 3 : 2}
                      opacity={1}
                    />
                  ))}
                  
                  {/* Center circle for donut effect - only for full size */}
                  {isFullSize && pieSlices.length > 1 && (
                    <Circle
                      cx={centerX}
                      cy={centerY}
                      r={pieRadius * 0.35}
                      fill="#fff"
                    />
                  )}
                  
                  {/* Value labels on slices */}
                  {pieSlices.map((slice, index) => {
                    if (slice.percentage < 0.08) return null; // Skip very small slices
                    const midAngle = (slice.startAngle + slice.endAngle) / 2;
                    const labelRadius = isFullSize ? (pieRadius * 0.6) : (pieRadius * 0.65);
                    const labelX = centerX + labelRadius * Math.cos(midAngle);
                    const labelY = centerY + labelRadius * Math.sin(midAngle);
                    
                    return (
                      <SvgText
                        key={`label-${index}`}
                        x={labelX}
                        y={labelY}
                        fontSize={slice.percentage > 0.15 ? (isFullSize ? 11 : 9) : (isFullSize ? 9 : 7)}
                        fill={slice.percentage > 0.2 ? "#fff" : "#333"}
                        fontWeight="700"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                      >
                        {slice.percentage > 0.15 ? `${(slice.percentage * 100).toFixed(0)}%` : ''}
                      </SvgText>
                    );
                  })}
                </Svg>
              </View>
            )}
        
        {/* Legend - always visible */}
        <View style={[styles.legendContainer, { marginTop: 16, width: '100%' }]}>
          <ScrollView
            showsVerticalScrollIndicator={isFullSize && pieSlices.length > 5}
            nestedScrollEnabled={true}
            contentContainerStyle={styles.legendContent}
          >
            {pieSlices.map((slice, index) => {
              const maxLabelLength = isFullSize ? 16 : 14;
              const displayLabel = slice.label.length > maxLabelLength 
                ? slice.label.substring(0, maxLabelLength - 1) + '…' 
                : slice.label;
              
              return (
                <View key={`legend-${index}`} style={styles.legendItem}>
                  <View style={[styles.legendColor, { backgroundColor: slice.color }]} />
                  <View style={styles.legendTextContainer}>
                    <Text style={styles.legendLabel} numberOfLines={1}>
                      {displayLabel}
                    </Text>
                    <Text style={styles.legendValue}>
                      ₹{slice.total.toFixed(2)} • {((slice.percentage * 100).toFixed(1))}%
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["left", "right", "bottom"]}>
      {/* Header */}
      <Header username={user?.username || 'User'} onUserPress={handleProfileNavigation} />

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={{ paddingBottom: 200 }} 
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Stats Row */}
        <View style={styles.quickStatsRow}>
          <View style={styles.statCard}>
            <Animated.View style={[styles.statIconContainer, { backgroundColor: '#E8F5E9', transform: [{ scale: iconScale }] }]}>
              <Ionicons name="today-outline" size={24} color="#2E7D32" />
            </Animated.View>
            <Text style={styles.statCardValue}>{formatCurrency(todaySales.amount)}</Text>
            <Text style={styles.statCardLabel}>Today&#39;s Sales</Text>
            <Text style={styles.statCardCount}>{todaySales.count} transactions</Text>
          </View>

          <View style={styles.statCard}>
            <Animated.View style={[styles.statIconContainer, { backgroundColor: '#E3F2FD', transform: [{ scale: iconScale }] }]}>
              <Ionicons name="calendar-outline" size={24} color="#1565C0" />
            </Animated.View>
            <Text style={styles.statCardValue}>{formatCurrency(weekSales.amount)}</Text>
            <Text style={styles.statCardLabel}>This Week</Text>
            <Text style={styles.statCardCount}>{weekSales.count} transactions</Text>
          </View>
        </View>

        {/* Main Overview Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Monthly Overview</Text>
            <Text style={styles.cardSubtitle}>{new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}</Text>
          </View>
          <Text style={styles.totalLabel}>Total Sale</Text>
          <Text style={styles.totalValue}>{formatCurrency(currentMonthTotal)}</Text>
          <View style={styles.growthContainer}>
            <View style={styles.growthBadge}>
              <Ionicons 
                name={growthPct >= 0 ? "trending-up" : "trending-down"} 
                size={16} 
                color={growthPct >= 0 ? '#059669' : '#d32f2f'} 
              />
              <Text style={[styles.growthText, { color: growthPct >= 0 ? '#059669' : '#d32f2f' }]}>
                {Math.abs(growthPct)}% {growthPct >= 0 ? 'growth' : 'decrease'} vs last month
              </Text>
            </View>
          </View>

          {/* Analytics Chart with Filters */}
          <View style={styles.chartBox}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Sales Trend</Text>
              <TouchableOpacity 
                onPress={() => setShowGraphModal(true)}
                style={styles.expandButton}
              >
                {/* <Ionicons name="expand-outline" size={20} color="#c6040a" /> */}
              </TouchableOpacity>
            </View>
            
            {/* Filter Buttons */}
            <View style={styles.filterRow}>
              <TouchableOpacity
                style={[styles.filterButton, graphView === 'days' && styles.activeFilterButton]}
                onPress={() => setGraphView('days')}
              >
                <Text style={[styles.filterButtonText, graphView === 'days' && styles.activeFilterButtonText]}>Days</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, graphView === 'weeks' && styles.activeFilterButton]}
                onPress={() => setGraphView('weeks')}
              >
                <Text style={[styles.filterButtonText, graphView === 'weeks' && styles.activeFilterButtonText]}>Weeks</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, graphView === 'months' && styles.activeFilterButton]}
                onPress={() => setGraphView('months')}
              >
                <Text style={[styles.filterButtonText, graphView === 'months' && styles.activeFilterButtonText]}>Months</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, graphView === 'custom' && styles.activeFilterButton]}
                onPress={() => setGraphView('custom')}
              >
                <Text style={[styles.filterButtonText, graphView === 'custom' && styles.activeFilterButtonText]}>Custom</Text>
              </TouchableOpacity>
            </View>
            
            {/* Custom Date Range Inputs */}
            {graphView === 'custom' && (
              <View style={styles.customDateRow}>
                <TouchableOpacity
                  style={styles.dateInputButton}
                  onPress={() => setShowStartDatePicker(true)}
                >
                  <Ionicons name="calendar-outline" size={16} color="#c6040a" />
                  <Text style={styles.dateInputText}>
                    {customStartDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.dateToText}>To</Text>
                <TouchableOpacity
                  style={styles.dateInputButton}
                  onPress={() => setShowEndDatePicker(true)}
                >
                  <Ionicons name="calendar-outline" size={16} color="#c6040a" />
                  <Text style={styles.dateInputText}>
                    {customEndDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            
            {/* Mini Chart */}
            <TouchableOpacity 
              onPress={() => setShowGraphModal(true)}
              activeOpacity={0.8}
            >
              {renderChart(graphData, false)}
            </TouchableOpacity>
          </View>
        </View>

        {/* Payment Breakdown Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Breakdown</Text>
          <View style={styles.paymentContainer}>
            <View style={styles.paymentItem}>
              <View style={[styles.paymentIcon, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="cash-outline" size={20} color="#4CAF50" />
              </View>
              <View style={styles.paymentDetails}>
                <Text style={styles.paymentLabel}>Cash</Text>
                <Text style={styles.paymentAmount}>{formatCurrency(paymentBreakdown.cash)}</Text>
                <Text style={styles.paymentPercent}>
                  {totalStats.amount > 0 ? Math.round((paymentBreakdown.cash / totalStats.amount) * 100) : 0}%
                </Text>
              </View>
            </View>
            <View style={styles.paymentDivider} />
            <View style={styles.paymentItem}>
              <View style={[styles.paymentIcon, { backgroundColor: '#FFF4E6' }]}>
                <Ionicons name="card-outline" size={20} color="#FF9800" />
              </View>
              <View style={styles.paymentDetails}>
                <Text style={styles.paymentLabel}>Credit</Text>
                <Text style={styles.paymentAmount}>{formatCurrency(paymentBreakdown.credit)}</Text>
                <Text style={styles.paymentPercent}>
                  {totalStats.amount > 0 ? Math.round((paymentBreakdown.credit / totalStats.amount) * 100) : 0}%
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Additional Stats Row */}
        <View style={styles.quickStatsRow}>
          <View style={styles.statCard}>
            <Animated.View style={[styles.statIconContainer, { backgroundColor: '#FFF5F5', transform: [{ scale: iconScale }] }]}>
              <Ionicons name="stats-chart-outline" size={24} color="#c6040a" />
            </Animated.View>
            <Text style={styles.statCardValue}>{formatCurrency(averageTransaction)}</Text>
            <Text style={styles.statCardLabel}>Avg Transaction</Text>
          </View>

          <View style={styles.statCard}>
            <Animated.View style={[styles.statIconContainer, { backgroundColor: '#F3E5F5', transform: [{ scale: iconScale }] }]}>
              <Ionicons name="receipt-outline" size={24} color="#7B1FA2" />
            </Animated.View>
            <Text style={styles.statCardValue}>{totalStats.count}</Text>
            <Text style={styles.statCardLabel}>Total Transactions</Text>
          </View>
        </View>

        {/* Recent Sales Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Recent Sales</Text>
            <TouchableOpacity onPress={() => router.push("/User-pages/AllSales" as any)}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {recentSales.length > 0 ? (
            <View style={styles.recentSalesList}>
              {recentSales.map((sale, index) => (
                <View key={`sale-${sale.id || 'unknown'}-${index}-${sale.invoiceNumber || sale.date || Date.now()}`} style={styles.recentSaleItem}>
                  <View style={[styles.saleIcon, { backgroundColor: sale.paymentMode === 'Credit' ? '#FFF4E6' : '#E8F5E9' }]}>
                    <Ionicons 
                      name={sale.paymentMode === 'Credit' ? "card-outline" : "cash-outline"} 
                      size={18} 
                      color={sale.paymentMode === 'Credit' ? '#FF9800' : '#4CAF50'} 
                    />
                  </View>
                  <View style={styles.recentSaleDetails}>
                    <Text style={styles.recentSaleName}>{sale.customerName || 'Customer'}</Text>
                    <Text style={styles.recentSaleDate}>{formatDate(sale.date)} • {sale.paymentMode}</Text>
                  </View>
                  <Text style={styles.recentSaleAmount}>₹ {parseFloat(sale.totalAmount || '0').toFixed(2)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="document-outline" size={48} color="#ccc" />
              <Text style={styles.emptyStateText}>No recent sales</Text>
            </View>
          )}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Floating CTA */}
      {/* <View style={styles.ctaWrap}>
        <TouchableOpacity style={styles.addSaleBtn} onPress={() => router.push("/Invoice/duplicateCredit")}>
          <Ionicons name="flash" size={18} color="#fff" />
          <Text style={styles.addSaleText}>Add Sale Now</Text>
        </TouchableOpacity>
      </View> */}

      {/* Graph Modal */}
      <Modal
        visible={showGraphModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGraphModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sales Trend Analysis</Text>
              <TouchableOpacity onPress={() => setShowGraphModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView 
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.modalScrollContent}
            >
              {/* Filter Buttons in Modal */}
              <View style={styles.modalFilterRow}>
                <TouchableOpacity
                  style={[styles.modalFilterButton, graphView === 'days' && styles.activeFilterButton]}
                  onPress={() => setGraphView('days')}
                >
                  <Text style={[styles.modalFilterButtonText, graphView === 'days' && styles.activeFilterButtonText]}>Days</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalFilterButton, graphView === 'weeks' && styles.activeFilterButton]}
                  onPress={() => setGraphView('weeks')}
                >
                  <Text style={[styles.modalFilterButtonText, graphView === 'weeks' && styles.activeFilterButtonText]}>Weeks</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalFilterButton, graphView === 'months' && styles.activeFilterButton]}
                  onPress={() => setGraphView('months')}
                >
                  <Text style={[styles.modalFilterButtonText, graphView === 'months' && styles.activeFilterButtonText]}>Months</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalFilterButton, graphView === 'custom' && styles.activeFilterButton]}
                  onPress={() => setGraphView('custom')}
                >
                  <Text style={[styles.modalFilterButtonText, graphView === 'custom' && styles.activeFilterButtonText]}>Custom</Text>
                </TouchableOpacity>
              </View>
              
              {/* Custom Date Range in Modal */}
              {graphView === 'custom' && (
                <View style={styles.modalCustomDateRow}>
                  <TouchableOpacity
                    style={styles.modalDateInputButton}
                    onPress={() => setShowStartDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={18} color="#c6040a" />
                    <Text style={styles.modalDateInputText}>
                      {customStartDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.dateToText}>To</Text>
                  <TouchableOpacity
                    style={styles.modalDateInputButton}
                    onPress={() => setShowEndDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={18} color="#c6040a" />
                    <Text style={styles.modalDateInputText}>
                      {customEndDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
              
              {/* Full-size Chart in Modal */}
              <View style={styles.modalChartContainer}>
                {renderChart(graphData, false)}
              </View>
              
              {/* Summary Stats */}
              <View style={styles.modalStats}>
                <View style={styles.modalStatItem}>
                  <Text style={styles.modalStatLabel}>Total</Text>
                  <Text style={styles.modalStatValue}>
                    ₹ {graphData.reduce((sum, d) => sum + d.total, 0).toFixed(2)}
                  </Text>
                </View>
                <View style={styles.modalStatItem}>
                  <Text style={styles.modalStatLabel}>Average</Text>
                  <Text style={styles.modalStatValue}>
                    ₹ {graphData.length > 0 ? (graphData.reduce((sum, d) => sum + d.total, 0) / graphData.length).toFixed(2) : '0.00'}
                  </Text>
                </View>
                <View style={styles.modalStatItem}>
                  <Text style={styles.modalStatLabel}>Peak</Text>
                  <Text style={styles.modalStatValue}>
                    ₹ {graphData.length > 0 ? Math.max(...graphData.map(d => d.total)).toFixed(2) : '0.00'}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Date Pickers */}
      {showStartDatePicker && (
        <DateTimePicker
          value={customStartDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, selectedDate) => {
            setShowStartDatePicker(Platform.OS === 'ios');
            if (selectedDate) {
              setCustomStartDate(selectedDate);
              if (selectedDate > customEndDate) {
                setCustomEndDate(selectedDate);
              }
            }
          }}
          maximumDate={customEndDate || new Date()}
        />
      )}
      
      {showEndDatePicker && (
        <DateTimePicker
          value={customEndDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, selectedDate) => {
            setShowEndDatePicker(Platform.OS === 'ios');
            if (selectedDate) {
              setCustomEndDate(selectedDate);
              if (selectedDate < customStartDate) {
                setCustomStartDate(selectedDate);
              }
            }
          }}
          minimumDate={customStartDate || new Date(2020, 0, 1)}
          maximumDate={new Date()}
        />
      )}

      <Footer />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb'
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerTitle: { marginLeft: 8, fontSize: 18, fontWeight: '600', color: '#111' },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  content: { 
    flex: 1,
    zIndex: 1,
  },
  quickStatsRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginTop: 12,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statCardValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#c6040a',
    marginBottom: 4,
  },
  statCardLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginBottom: 2,
  },
  statCardCount: {
    fontSize: 10,
    color: '#999',
  },
  card: { 
    backgroundColor: '#fff', 
    marginHorizontal: 12, 
    marginTop: 12,
    borderRadius: 12, 
    padding: 16, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: { 
    fontSize: 16, 
    fontWeight: '700',
    color: '#000', 
    paddingVertical: 5,
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  totalLabel: { 
    fontSize: 12, 
    color: '#666', 
    textAlign: 'center',
    fontWeight: '500',
  },
  totalValue: { 
    fontSize: 32, 
    fontWeight: '800', 
    color: '#c6040a', 
    textAlign: 'center', 
    marginTop: 4,
    marginBottom: 12,
  },
  growthContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  growthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  growthText: { 
    fontSize: 12, 
    fontWeight: '600',
  },
  chartBox: { 
    backgroundColor: '#F8F9FA', 
    marginTop: 12, 
    borderRadius: 10, 
    borderWidth: 1, 
    borderColor: '#E5E7EB', 
    overflow: 'hidden', 
    paddingHorizontal: 16, 
    paddingTop: 16,
    paddingBottom: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  expandButton: {
    padding: 4,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  activeFilterButton: {
    backgroundColor: '#FFF5F5',
    borderColor: '#c6040a',
  },
  filterButtonText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#666',
  },
  activeFilterButtonText: {
    color: '#c6040a',
    fontWeight: '600',
  },
  customDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  dateInputButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#F5F5F5',
    borderRadius: 6,
  },
  dateInputText: {
    fontSize: 11,
    color: '#333',
    fontWeight: '500',
  },
  dateToText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
  },
  emptyChart: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyChartText: {
    marginTop: 8,
    fontSize: 12,
    color: '#999',
  },
  chartWrapper: {
    position: 'relative',
    overflow: 'hidden',
    flex: 1,
  },
  yAxisContainer: {
    position: 'absolute',
    left: 0,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  yAxisLabel: {
    position: 'absolute',
    left: 8,
    height: 16,
    justifyContent: 'center',
  },
  yAxisLabelText: {
    color: '#666',
    fontWeight: '500',
  },
  chartScrollView: {
    flex: 1,
  },
  barRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 120 },
  barWrap: { alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: 28, backgroundColor: '#3B82F6', borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  barLabelContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  barLabel: { 
    fontSize: 9, 
    color: '#666', 
    fontWeight: '500',
    textAlign: 'center',
  },
  labelRow: { 
    flexDirection: 'row', 
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    marginTop: 4,
    minHeight: 24,
    width: '100%',
  },
  paymentContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  paymentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentDetails: {
    flex: 1,
  },
  paymentLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginBottom: 2,
  },
  paymentPercent: {
    fontSize: 11,
    color: '#999',
  },
  paymentDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  recentSalesList: {
    marginTop: 8,
  },
  recentSaleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  saleIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  recentSaleDetails: {
    flex: 1,
  },
  recentSaleName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  recentSaleDate: {
    fontSize: 11,
    color: '#999',
  },
  recentSaleAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#28a745',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#999',
    marginTop: 12,
  },
  viewAllText: {
    fontSize: 13,
    color: '#c6040a',
    fontWeight: '600',
  },
  ctaWrap: { position: 'absolute', left: 0, right: 0, bottom: 90, alignItems: 'center',zIndex: 1000 },
  addSaleBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#c6040a', 
    borderRadius: 28, 
    paddingHorizontal: 18, 
    paddingVertical: 12, 
    shadowColor: '#c6040a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
    bottom: 70,
  },
  addSaleText: { color: '#fff', marginLeft: 8, fontWeight: '700', fontSize: 15 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: Dimensions.get('window').width - 32,
    maxHeight: Dimensions.get('window').height * 0.9,
    padding: 20,
    overflow: 'hidden',
  },
  modalScrollContent: {
    paddingBottom: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  modalFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  modalFilterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  modalFilterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  modalCustomDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  modalDateInputButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  modalDateInputText: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  modalChartContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 320,
    maxHeight: Dimensions.get('window').height * 0.4,
    overflow: 'visible',
  },
  modalLabelRow: {
    marginTop: 8,
    minHeight: 28,
  },
  modalBarLabelContainer: {
    minWidth: 0, // Allow flexible width
  },
  modalBarLabel: {
    fontSize: 10,
    textAlign: 'center',
  },
  modalStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  modalStatItem: {
    alignItems: 'center',
  },
  modalStatLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 4,
  },
  modalStatValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2196F3', // Blue instead of red
  },
  pieChartContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRadius: 0,
  },
  pieChartWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  legendContainer: {
    justifyContent: 'flex-start',
    paddingVertical: 4,
  },
  legendContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 2,
    minHeight: 36,
    width: '50%',
    paddingRight: 8,
  },
  legendColor: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  legendTextContainer: {
    flex: 1,
  },
  legendLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  legendValue: {
    fontSize: 11,
    color: '#666',
    fontWeight: '500',
  },
});

export default Dashboard;


