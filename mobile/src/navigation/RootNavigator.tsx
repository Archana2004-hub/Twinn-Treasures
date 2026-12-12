import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { COLORS } from '../theme/theme';

import { AuthScreen } from '../screens/auth/AuthScreen';
import { AdminLoginScreen } from '../screens/auth/AdminLoginScreen';

import { ShopScreen, ShopStackParamList } from '../screens/user/ShopScreen';
import { ProductDetailScreen } from '../screens/user/ProductDetailScreen';
import { CartScreen, CartStackParamList } from '../screens/user/CartScreen';
import { CheckoutScreen } from '../screens/user/CheckoutScreen';
import { OrdersScreen, OrdersStackParamList } from '../screens/user/OrdersScreen';
import { OrderTrackingScreen } from '../screens/user/OrderTrackingScreen';
import { ReviewsScreen } from '../screens/user/ReviewsScreen';
import { ProfileScreen } from '../screens/user/ProfileScreen';

import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { AdminProductsScreen, AdminProductsStackParamList } from '../screens/admin/AdminProductsScreen';
import { AdminProductFormScreen } from '../screens/admin/AdminProductFormScreen';
import { AdminBannersScreen } from '../screens/admin/AdminBannersScreen';
import { AdminCategoriesScreen } from '../screens/admin/AdminCategoriesScreen';
import { AdminOrdersScreen, AdminOrdersStackParamList } from '../screens/admin/AdminOrdersScreen';
import { AdminOrderDetailScreen } from '../screens/admin/AdminOrderDetailScreen';
import { AdminReviewsScreen } from '../screens/admin/AdminReviewsScreen';
import { AdminAccountScreen } from '../screens/admin/AdminAccountScreen';

export type AuthStackParamList = {
  UserAuth: undefined;
  AdminLogin: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const ShopStack = createNativeStackNavigator<ShopStackParamList>();
const CartStack = createNativeStackNavigator<CartStackParamList>();
const OrdersStack = createNativeStackNavigator<OrdersStackParamList>();
const AdminProductsStack = createNativeStackNavigator<AdminProductsStackParamList>();
const AdminOrdersStack = createNativeStackNavigator<AdminOrdersStackParamList>();

const UserTabs = createBottomTabNavigator();
const AdminTabs = createBottomTabNavigator();

function ShopNavigator() {
  return (
    <ShopStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerStyle: { backgroundColor: COLORS.surface },
      }}
    >
      <ShopStack.Screen name="ShopHome" component={ShopScreen} options={{ headerShown: false }} />
      <ShopStack.Screen
        name="ProductDetail"
        component={ProductDetailScreen}
        options={{ title: 'Gift Details' }}
      />
    </ShopStack.Navigator>
  );
}

function CartNavigator() {
  return (
    <CartStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerStyle: { backgroundColor: COLORS.surface },
      }}
    >
      <CartStack.Screen name="CartHome" component={CartScreen} options={{ headerShown: false }} />
      <CartStack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{ title: 'Cash on Delivery Checkout' }}
      />
    </CartStack.Navigator>
  );
}

function OrdersNavigator() {
  return (
    <OrdersStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerStyle: { backgroundColor: COLORS.surface },
      }}
    >
      <OrdersStack.Screen name="OrdersHome" component={OrdersScreen} options={{ headerShown: false }} />
      <OrdersStack.Screen
        name="OrderTracking"
        component={OrderTrackingScreen}
        options={{ title: 'Order Status' }}
      />
    </OrdersStack.Navigator>
  );
}

function UserTabNavigator() {
  const { cart } = useCart();

  return (
    <UserTabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primaryDark,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
          shadowColor: '#8B4A32',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 8,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = 'gift-outline';
          if (route.name === 'Shop') icon = focused ? 'sparkles' : 'sparkles-outline';
          else if (route.name === 'Reviews') icon = focused ? 'star' : 'star-outline';
          else if (route.name === 'Cart') icon = focused ? 'bag-handle' : 'bag-handle-outline';
          else if (route.name === 'Orders') icon = focused ? 'heart' : 'heart-outline';
          else if (route.name === 'Profile') icon = focused ? 'person' : 'person-outline';
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <UserTabs.Screen name="Shop" component={ShopNavigator} />
      <UserTabs.Screen name="Reviews" component={ReviewsScreen} />
      <UserTabs.Screen
        name="Cart"
        component={CartNavigator}
        options={{
          title: 'Bag',
          tabBarBadge: cart.totalItems > 0 ? cart.totalItems : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.primary, color: '#FFFFFF' },
        }}
      />
      <UserTabs.Screen name="Orders" component={OrdersNavigator} />
      <UserTabs.Screen name="Profile" component={ProfileScreen} />
    </UserTabs.Navigator>
  );
}

function AdminProductsNavigator() {
  return (
    <AdminProductsStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerStyle: { backgroundColor: COLORS.surface },
      }}
    >
      <AdminProductsStack.Screen
        name="AdminProductsList"
        component={AdminProductsScreen}
        options={{ headerShown: false }}
      />
      <AdminProductsStack.Screen
        name="AdminProductForm"
        component={AdminProductFormScreen}
        options={({ route }) => ({
          title: route.params?.product ? 'Edit Gift Item' : 'Add Gift Item',
        })}
      />
      <AdminProductsStack.Screen
        name="AdminBanners"
        component={AdminBannersScreen}
        options={{ title: 'Home Slides / Banners' }}
      />
      <AdminProductsStack.Screen
        name="AdminCategories"
        component={AdminCategoriesScreen}
        options={{ title: 'Manage Categories' }}
      />
    </AdminProductsStack.Navigator>
  );
}

function AdminOrdersNavigator() {
  return (
    <AdminOrdersStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerStyle: { backgroundColor: COLORS.surface },
      }}
    >
      <AdminOrdersStack.Screen
        name="AdminOrdersList"
        component={AdminOrdersScreen}
        options={{ headerShown: false }}
      />
      <AdminOrdersStack.Screen
        name="AdminOrderDetail"
        component={AdminOrderDetailScreen}
        options={{ title: 'Manage Order' }}
      />
    </AdminOrdersStack.Navigator>
  );
}

function AdminTabNavigator() {
  return (
    <AdminTabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primaryDark,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
          shadowColor: '#8B4A32',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 8,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = 'grid-outline';
          if (route.name === 'Dashboard') icon = focused ? 'grid' : 'grid-outline';
          else if (route.name === 'Catalog') icon = focused ? 'gift' : 'gift-outline';
          else if (route.name === 'Orders') icon = focused ? 'clipboard' : 'clipboard-outline';
          else if (route.name === 'Reviews') icon = focused ? 'star' : 'star-outline';
          else if (route.name === 'Admin') icon = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <AdminTabs.Screen name="Dashboard" component={AdminDashboardScreen} />
      <AdminTabs.Screen name="Catalog" component={AdminProductsNavigator} />
      <AdminTabs.Screen name="Orders" component={AdminOrdersNavigator} />
      <AdminTabs.Screen name="Reviews" component={AdminReviewsScreen} />
      <AdminTabs.Screen name="Admin" component={AdminAccountScreen} />
    </AdminTabs.Navigator>
  );
}

export function RootNavigator() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: COLORS.background,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="UserAuth" component={AuthScreen} />
          <AuthStack.Screen name="AdminLogin" component={AdminLoginScreen} />
        </AuthStack.Navigator>
      ) : user.role === 'admin' ? (
        <AdminTabNavigator />
      ) : (
        <UserTabNavigator />
      )}
    </NavigationContainer>
  );
}
