import { Text, ScrollView, StyleSheet } from 'react-native';
import { VStack } from '../../components/Stack';
import { GlobalStyles } from '@/styles';
import { Link, type Href } from 'expo-router';
import Grid from '@/components/Grid';
import { FontAwesome5 } from '@react-native-vector-icons/fontawesome5';

interface ResourceProps {
  title: string;
  description: string;
  link: Href;
}

const websites: ResourceProps[] = [
  {
    title: 'Check Before You Act',
    description: 'The Tennessee Elder Justice Coalition created this website to help protect older citizens and provide them with the resources they need.',
    link: 'https://checkbeforeyouacttn.org/'
  },
  {
    title: 'FBI Internet Crime Complaint Center',
    description: 'Report cyber-enabled scams, cryptocurrency fraud, and other internet crime.',
    link: 'https://www.ic3.gov'
  },
  {
    title: 'Federal Trade Comission',
    description: 'Report scams, deceptive practices, and consumer fraud to help identify patterns.',
    link: 'https://reportfraud.ftc.gov'
  },
  {
    title: 'AARP Fraud Watch Network',
    description: 'Learn how to spot scams and get guidance if you or someone you know has been targeted.',
    link: 'https://www.aarp.org/money/scams-fraud/about-fraud-watch-network/'
  },
  {
    title: 'SafeSeniorTN',
    description: 'Find Tennessee-focused information about online fraud, healthcare fraud, financial exploitation, personal safety, and Silver Alerts.',
    link: 'https://www.safeseniortn.com'
  },


];

const phoneNumbers: ResourceProps[] = [
  {
    title: 'Tennessee Adult Protective Services: 1-888-277-8366',
    description: 'Report suspected abuse, neglect, or exploitation of a vulnerable adult. Available 24/7.',
    link: 'tel:18882778366'
  },
  {
    title: 'National Elder Fraud Hotline: 1-833-FRAUD-11',
    description: 'Free reporting support for people age 60 and older, Monday–Friday, 10 a.m.–6 p.m. ET.',
    link: 'tel:18333728311'
  },

];


const ResourceCard = ({ title, description, link }: ResourceProps) => {
  const isPhoneNumber = link.toString().includes('tel');
  return (<VStack style={styles.card}>
    <Link href={link} style={styles.websiteLink}>
      {title + ' '}
      <FontAwesome5
        name={isPhoneNumber ? 'phone' : 'arrow-right'}
        color='#0000EE'
        size={20}
        iconStyle='solid'
      />
    </Link>
    <Text style={styles.description}>{description}</Text>
  </VStack>);
};

export default function ResourcesView() {
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={GlobalStyles.container} keyboardShouldPersistTaps="handled">
    <Text style={GlobalStyles.title}>Resources</Text>
    <Text style={GlobalStyles.heading}>Website Links</Text>
    <Grid
      data={websites}
      renderItem={({ item }) => <ResourceCard {...item} />}
      keyExtractor={item => item.title}
      itemWidth={300}
      gap={20}
    />

    <Text style={GlobalStyles.heading}>Phone Numbers</Text>

    <Grid
      data={phoneNumbers}
      renderItem={({ item }) => <ResourceCard {...item} />}
      keyExtractor={item => item.title}
      itemWidth={300}
      gap={20}
    />
  </ScrollView>;
}

const styles = StyleSheet.create({
  websiteLink: {
    color: '#0000EE',
    textDecorationLine: 'underline',
    fontSize: 20,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  description: {
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 8,
    borderWidth: 0.5,
    height: 150,
  }
});
