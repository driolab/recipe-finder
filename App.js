
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  ScrollView,
  Keyboard,
  Platform,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

const Stack = createNativeStackNavigator();
const API = 'https://www.themealdb.com/api/json/v1/1/';

const colors = {
  cream: '#F8F1E5',
  brown: '#543725',
  terracotta: '#A65C3D',
  beige: '#E9DBCC',
  white: '#FFFCF6',
  muted: '#795F4D',
  border: '#D6C5B4',
};

const serif = Platform.OS === 'ios' ? 'Georgia' : 'serif';

// Fetch data from the API with an 8-second timeout.
async function fetchData(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error('Request failed');
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

// Reusable button component.
function ActionButton({ title, onPress, disabled }) {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text style={styles.buttonText}>{title}</Text>
    </TouchableOpacity>
  );
}

// SCREEN 1: Search and recipe list.
function SearchScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [lastSearch, setLastSearch] = useState('pasta');
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  async function searchMeals(value, retry = false) {
    const term = value.trim();

    Keyboard.dismiss();

    if (!term) {
      setMeals([]);
      setError('');
      setLastSearch('');
      setLoading(false);
      setRetryCount(0);
      return;
    }

    setLastSearch(term);
    setLoading(true);
    setError('');
    setMeals([]);

    if (!retry) {
      setRetryCount(0);
    }

    try {
      const data = await fetchData(
        API + 'search.php?s=' + encodeURIComponent(term)
      );

      setMeals(data.meals || []);
      setRetryCount(0);
    } catch (err) {
      setError(
        'We could not reach the kitchen. Check your internet connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    searchMeals('pasta');
  }, []);

  function retrySearch() {
    if (retryCount >= 5 || loading) return;

    setRetryCount((previous) => previous + 1);
    searchMeals(lastSearch, true);
  }

  function quickSearch(term) {
    setQuery(term);
    searchMeals(term);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchSection}>
        <Text style={styles.brand}>THE RECIPE EDIT</Text>

        <Text style={styles.heroTitle}>Good food,</Text>
        <Text style={styles.heroItalic}>good mood.</Text>

        <Text style={styles.subtitle}>
          A little inspiration for your next meal.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Find a recipe..."
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          keyboardType="default"
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!loading}
          accessibilityLabel="Search by recipe name"
          onSubmitEditing={() => searchMeals(query)}
        />

        <ActionButton
          title="Explore recipes"
          onPress={() => searchMeals(query)}
          disabled={loading}
        />

        <View style={styles.suggestions}>
          {['Pasta', 'Chicken', 'Cake'].map((term) => (
            <TouchableOpacity
              key={term}
              style={styles.chip}
              onPress={() => quickSearch(term)}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel={'Search for ' + term}
            >
              <Text style={styles.chipText}>{term}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator
            size="large"
            color={colors.terracotta}
          />

          <Text style={styles.stateTitle}>
            Something delicious is coming...
          </Text>

          <Text style={styles.stateText}>
            {retryCount > 0
              ? 'Retry attempt ' + retryCount + ' of 5'
              : 'Finding recipes for you.'}
          </Text>
        </View>
      ) : error ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateTitle}>
            A little interruption
          </Text>

          <Text style={styles.stateText}>{error}</Text>

          <Text style={styles.stateText}>
            Retry attempts: {retryCount}/5
          </Text>

          {retryCount < 5 ? (
            <ActionButton
              title="Try again"
              onPress={retrySearch}
            />
          ) : (
            <Text style={styles.stateText}>
              Retry limit reached. Start a new search to try again.
            </Text>
          )}
        </View>
      ) : meals.length === 0 ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateTitle}>
            {lastSearch
              ? 'Nothing on the menu'
              : 'What are you craving?'}
          </Text>

          <Text style={styles.stateText}>
            {lastSearch
              ? 'No recipes found for "' +
                lastSearch +
                '". Try a different search.'
              : 'Enter a recipe name or choose one of the suggestions above.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={meals}
          keyExtractor={(item) => item.idMeal}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.resultsHeader}>
              <Text style={styles.sectionTitle}>
                From the kitchen
              </Text>

              <Text style={styles.resultCount}>
                {meals.length} recipes found for "{lastSearch}"
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              accessibilityRole="button"
              accessibilityLabel={'View recipe for ' + item.strMeal}
              onPress={() =>
                navigation.navigate('RecipeDetails', {
                  mealId: item.idMeal,
                })
              }
            >
              <Image
                source={{ uri: item.strMealThumb }}
                style={styles.cardImage}
                accessibilityLabel={item.strMeal}
              />

              <View style={styles.cardContent}>
                <Text style={styles.eyebrow}>
                  {[item.strArea, item.strCategory]
                    .filter(Boolean)
                    .join(' / ')
                    .toUpperCase()}
                </Text>

                <Text style={styles.cardTitle}>
                  {item.strMeal}
                </Text>

                <Text style={styles.linkText}>
                  Discover recipe →
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListFooterComponent={
            <Text style={styles.credit}>
              Recipes provided by TheMealDB
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

// SCREEN 2: Recipe details using the meal ID parameter.
function DetailScreen({ route }) {
  const { mealId } = route.params;

  const [meal, setMeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDetails() {
    setLoading(true);
    setError('');

    try {
      const data = await fetchData(
        API + 'lookup.php?i=' + encodeURIComponent(mealId)
      );

      if (!data.meals || !data.meals.length) {
        throw new Error('Recipe not found');
      }

      setMeal(data.meals[0]);
    } catch (err) {
      setError(
        'We could not load this recipe. Check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetails();
  }, [mealId]);

  if (loading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator
          size="large"
          color={colors.terracotta}
        />
        <Text style={styles.stateTitle}>
          Preparing your recipe...
        </Text>
      </View>
    );
  }

  if (error || !meal) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateTitle}>
          A little interruption
        </Text>

        <Text style={styles.stateText}>{error}</Text>

        <ActionButton
          title="Try again"
          onPress={loadDetails}
        />
      </View>
    );
  }

  // Extract relevant ingredients and measurements.
  const ingredients = [];

  for (let i = 1; i <= 20; i++) {
    const ingredient = meal['strIngredient' + i];
    const measure = meal['strMeasure' + i];

    if (ingredient && ingredient.trim()) {
      ingredients.push({
        name: ingredient.trim(),
        measure: measure ? measure.trim() : '',
      });
    }
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['bottom']}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.detailContent}>
          <Image
            source={{ uri: meal.strMealThumb }}
            style={styles.detailImage}
            accessibilityLabel={meal.strMeal}
          />

          <Text style={styles.eyebrow}>
            FROM THE KITCHEN
          </Text>

          <Text style={styles.detailTitle}>
            {meal.strMeal}
          </Text>

          <View style={styles.suggestions}>
            {meal.strArea ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>
                  {meal.strArea}
                </Text>
              </View>
            ) : null}

            {meal.strCategory ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>
                  {meal.strCategory}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.divider} />

          <Text style={styles.eyebrow}>01 / WHAT YOU NEED</Text>

          <Text style={styles.sectionTitle}>
            Ingredients
          </Text>

          <Text style={styles.resultCount}>
            {ingredients.length} ingredients
          </Text>

          <View style={styles.ingredientBox}>
            {ingredients.map((item, index) => (
              <View
                key={index}
                style={styles.ingredientRow}
              >
                <Text style={styles.ingredientName}>
                  {item.name}
                </Text>

                <Text style={styles.measure}>
                  {item.measure}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          <Text style={styles.eyebrow}>02 / LET'S COOK</Text>

          <Text style={styles.sectionTitle}>
            The method
          </Text>

          <Text style={styles.instructions}>
            {meal.strInstructions ||
              'Cooking instructions are not available.'}
          </Text>

          <Text style={styles.closing}>
            Made with a little love.
          </Text>

          <Text style={styles.credit}>
            Recipe provided by TheMealDB
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Stack navigation connects the two screens.
export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />

      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.cream,
            },
            headerTintColor: colors.brown,
            headerTitleStyle: {
              fontWeight: '600',
            },
            headerShadowVisible: false,
            contentStyle: {
              backgroundColor: colors.cream,
            },
          }}
        >
          <Stack.Screen
            name="Search"
            component={SearchScreen}
            options={{
              headerShown: false,
            }}
          />

          <Stack.Screen
            name="RecipeDetails"
            component={DetailScreen}
            options={{
              title: 'Recipe details',
              headerBackTitle: 'Recipes',
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

// Visual design: cream, brown and terracotta.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },

  searchSection: {
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 10,
  },

  brand: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 3,
    color: colors.terracotta,
    marginBottom: 14,
  },

  heroTitle: {
    fontFamily: serif,
    fontSize: 38,
    color: colors.brown,
    lineHeight: 44,
  },

  heroItalic: {
    fontFamily: serif,
    fontStyle: 'italic',
    fontSize: 38,
    color: colors.brown,
    lineHeight: 44,
  },

  subtitle: {
    fontSize: 14,
    color: colors.muted,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 18,
  },

  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.brown,
    marginBottom: 10,
    minHeight: 48,
  },

  button: {
    backgroundColor: colors.brown,
    paddingVertical: 15,
    paddingHorizontal: 22,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },

  buttonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
  },

  disabled: {
    opacity: 0.6,
  },

  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    marginBottom: 8,
  },

  chip: {
    backgroundColor: colors.beige,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 24,
  },

  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.brown,
  },

  list: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },

  resultsHeader: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 14,
    marginBottom: 15,
  },

  sectionTitle: {
    fontFamily: serif,
    fontSize: 27,
    color: colors.brown,
    marginBottom: 8,
  },

  resultCount: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: 8,
  },

  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },

  cardImage: {
    width: '100%',
    height: 190,
    backgroundColor: colors.beige,
  },

  cardContent: {
    padding: 18,
  },

  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: colors.terracotta,
    marginBottom: 9,
  },

  cardTitle: {
    fontFamily: serif,
    fontSize: 25,
    color: colors.brown,
    lineHeight: 31,
  },

  linkText: {
    color: colors.brown,
    fontWeight: '600',
    fontSize: 14,
    marginTop: 14,
  },

  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.cream,
  },

  stateTitle: {
    fontFamily: serif,
    fontSize: 25,
    color: colors.brown,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 8,
  },

  stateText: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 22,
    marginVertical: 10,
  },

  detailContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },

  detailImage: {
    width: '100%',
    height: 280,
    borderRadius: 18,
    backgroundColor: colors.beige,
    marginBottom: 24,
  },

  detailTitle: {
    fontFamily: serif,
    fontSize: 34,
    lineHeight: 41,
    color: colors.brown,
    marginBottom: 4,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 24,
  },

  ingredientBox: {
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },

  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.beige,
    gap: 12,
  },

  ingredientName: {
    fontSize: 15,
    color: colors.brown,
    flex: 1,
  },

  measure: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'right',
    flexShrink: 1,
  },

  instructions: {
    fontSize: 16,
    color: colors.brown,
    lineHeight: 27,
  },

  closing: {
    fontFamily: serif,
    fontStyle: 'italic',
    fontSize: 23,
    color: colors.terracotta,
    textAlign: 'center',
    marginTop: 32,
  },

  credit: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 12,
  },
});
