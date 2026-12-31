import { Text, ScrollView, StyleSheet } from 'react-native';
import { GlobalStyles } from '@/styles';
import { Link } from 'expo-router';

export default function ResourcesView() {
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={GlobalStyles.container} keyboardShouldPersistTaps="handled">
    <Text style={GlobalStyles.title}>Resources</Text>
    <Text style={GlobalStyles.heading}>Website Links</Text>
    <Link href="https://checkbeforeyouacttn.org/#resources" style={styles.websiteLink}>Check Before You Act</Link>
    <Link href="https://www.ic3.gov" style={styles.websiteLink}>FBI Internet Crime Complaint Center</Link>
    <Link href="https://reportfraud.ftc.gov" style={styles.websiteLink}>Report Fraud Here</Link>
    <Link href="https://www.aarp.org/money/scams-fraud/about-fraud-watch-network/" style={styles.websiteLink}>AARP Fraud Watch Network</Link>
    <Link href="https://www.safeseniortn.com" style={styles.websiteLink}>SafeSeniorTN</Link>
    <Text style={GlobalStyles.heading}>Phone Numbers</Text>
    <Link href="tel:18882778366" style={styles.websiteLink}>Tennessee Adult Protective Services: 1-888-277-8366</Link>
    <Link href="tel:18333728311" style={styles.websiteLink}>National Elder Fraud Hotline: 1-833-FRAUD-11</Link>


  </ScrollView>;
}

const styles = StyleSheet.create({
  websiteLink: {
    color: '#0000EE',
    textDecorationLine: 'underline',
    fontSize: 20,
    paddingBottom: 15,
  }
});
