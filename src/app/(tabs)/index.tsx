import * as Clipboard from 'expo-clipboard';
import { useCallback, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions } from "react-native";
import { HStack, VStack } from '@/components/Stack';
import { useImageToText } from '@/hooks/useImageToText';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import { ScamClassifier } from '@/models/ScamClassifier';
import { scoreHardPositives } from '@/models/ScamSignals';
// import urlTest from '../utils/urlTest';
import spellcheckPassage from '@/utils/spellcheck';
import { GlobalStyles } from '@/styles';
import ImageToTextButton from '@/app/Components/ImageToTextButton';
import SpeechToTextButton from '@/app/Components/SpeechToTextButton';
import TalkingToThemButton from '@/app/Components/TalkingToThemButton';
import TalkingToThemView from '@/app/Components/TalkingToThemView';
import TrustedContactsView from '@/app/Components/TrustedContactsView';

export default function Index() {
  const [text, setText] = useState('');
  const [isScam, setIsScam] = useState<boolean | null>(null);
  const [probability, setProbability] = useState<number | null>(null);
  // const [urlScore, setUrlScore] = useState<number | null>(null);
  const [contactsModalVisible, setContactsModalVisible] = useState(false);
  const [talkingModalVisible, setTalkingModalVisible] = useState(false);

  const classifier = useMemo(() => ScamClassifier.fromBundled(), []);

  const handleTextChange = useCallback((inputText: string) => {
    setText(inputText);

    if (inputText.trim().length !== 0) {
      const result = classifier.predict(inputText);
      const hardPositives = scoreHardPositives(inputText);
      let spellcheckScore = 0;
      spellcheckPassage(inputText).then((numMistakes) => {
        console.log(numMistakes);
        spellcheckScore = numMistakes;
      });

      const score = result.score + hardPositives.score + spellcheckScore;
      // Sigmoid function to convert score to probability
      const prob = 1 / (1 + Math.exp(-score));
      setIsScam(prob >= 0.5);
      setProbability(prob);
      // setUrlScore(urlTest(inputText));
    } else {
      setIsScam(null);
      setProbability(null);
      // setUrlScore(null);
    }
  }, [classifier]);

  const speech = useSpeechToText(handleTextChange);
  const image = useImageToText(handleTextChange);
  const { width } = useWindowDimensions();
  const isNarrow = width < 480;

  const handlePaste = async () => {
    try {
      const copiedText = await Clipboard.getStringAsync();
      if (copiedText && copiedText.trim().length > 0) {
        handleTextChange(copiedText);
      } else {
        Alert.alert('Clipboard Empty', 'No copied text was found on your clipboard to paste.');
      }
    } catch {
      Alert.alert('Error', 'Could not read from clipboard.');
    }
  };

  const handleClear = () => {
    handleTextChange('');
  };

  const actionButtons = (
    <>
      {speech.supported && (
        <SpeechToTextButton
          status={speech.status}
          style={styles.actionButton}
          textStyle={styles.actionButtonText}
          onStart={speech.start}
          onStop={speech.stop}
        />
      )}
      <Pressable style={[styles.actionButton, styles.outlineButton]} onPress={handlePaste}>
        <Text style={[styles.actionButtonText, styles.outlineButtonText]}>Paste Copied Message</Text>
      </Pressable>
      <ImageToTextButton
        status={image.status}
        style={[styles.actionButton, styles.outlineButton]}
        textStyle={[styles.actionButtonText, styles.outlineButtonText]}
        onPress={image.pick}
      />
    </>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={GlobalStyles.container} keyboardShouldPersistTaps="handled">
        <Text style={GlobalStyles.title}>Check Before You Act</Text>
        <TalkingToThemButton onPress={() => setTalkingModalVisible(true)}/>

        <Modal
          visible={contactsModalVisible}
          animationType='fade'
          transparent={true}
          onRequestClose={() => setContactsModalVisible(false)}
        >
          <TrustedContactsView message={text} onClose={() => setContactsModalVisible(false)}/>
        </Modal>

        <Modal
          visible={talkingModalVisible}
          animationType='fade'
          transparent={true}
          onRequestClose={() => setTalkingModalVisible(false)}
        >
          <TalkingToThemView onClose={() => setTalkingModalVisible(false)} />
        </Modal>

        <Text style={[GlobalStyles.heading, { marginTop: 20, marginLeft: 20, marginRight: 20 }]}>Check a suspicious text, email, social message, phone number, link description, or voicemail summary</Text>

        {isNarrow ? (
          <VStack spacing={10} style={styles.actionGroup}>{actionButtons}</VStack>
        ) : (
          <HStack spacing={10} style={styles.actionGroup}>{actionButtons}</HStack>
        )}
        {(speech.error ?? image.error) !== null && (
          <Text style={styles.speechError}>{speech.error ?? image.error}</Text>
        )}

        <TextInput
          style={[GlobalStyles.input, GlobalStyles.mainInput]}
          onChangeText={handleTextChange}
          value={text}
          placeholder="Or type message here..."
          placeholderTextColor="#555"
          multiline={true}
          numberOfLines={6}
        />

        {text.length > 0 && (
          <Pressable style={styles.clearButton} onPress={handleClear}>
            <Text style={styles.clearButtonText}>Clear Message</Text>
          </Pressable>
        )}

        {isScam !== null && (
          <Text style={isScam ? GlobalStyles.resultScam : GlobalStyles.resultSafe}>{
            isScam ? 'This is very likely a scam. Please check with someone you trust.' : 'This may not be a scam, but proceed with caution.'
          }</Text>
        )}
        {probability !== null && (
          <VStack align="center" spacing={0} style={{ padding: 10 }}>
            <Text>
              Confidence: {(probability * 100).toFixed(1)}%
            </Text>

            <Pressable style={GlobalStyles.contactsButton} onPress={() => setContactsModalVisible(true)}>
              <Text style={GlobalStyles.contactsButtonText}>Ask Trusted Contacts</Text>
            </Pressable>
          </VStack>
        )}

        {/* {urlScore !== null && (
          <Text>URL score: {urlScore}</Text>
        )} */}

        <Text style={styles.disclaimerText}>This only looks for patterns commonly associated with scams. It is not 100% accurate and should not be considered a guarantee of safety. Always check with people you trust if you are unsure.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  actionGroup: {
    width: '100%',
    maxWidth: 520,
    marginTop: 10,
    marginBottom: 10,
  },
  actionButton: {
    backgroundColor: '#0056b3',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 64,
    elevation: 3,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  outlineButton: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#0056b3',
    elevation: 0,
  },
  outlineButtonText: {
    color: '#0056b3',
  },
  clearButton: {
    marginTop: 6,
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  clearButtonText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600',
  },
  speechError: {
    color: '#c32323',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  disclaimerText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#645d5d',
    fontStyle: 'italic',
    marginLeft: "5%",
    marginRight: "5%",
  },
});
